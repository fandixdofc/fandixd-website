-- Upgrade 53: cash ledger, independent of order/payment state.
create schema fandixd_finance53;
revoke all on schema fandixd_finance53 from public,anon,authenticated,service_role;
grant usage on schema fandixd_finance53 to authenticated;
create table fandixd_finance53.entries(
 id uuid primary key default gen_random_uuid(),
 client_nonce uuid not null unique,
 entry_date date not null check(entry_date between '2000-01-01' and '2100-12-31'),
 direction text not null check(direction in ('income','expense')),
 category text not null check((direction='income' and category in ('services','topup','other_income')) or (direction='expense' and category in ('supplier','hosting','marketing','tools','refund','operations','other_expense'))),
 amount_idr bigint not null check(amount_idr between 1 and 1000000000000),
 method text not null check(method in ('cash','bank','ewallet','qris','other')),
 reference text not null default '' check(char_length(reference)<=100),
 description text not null check(char_length(btrim(description)) between 1 and 300),
 created_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default clock_timestamp(),
 voided_at timestamptz,
 voided_by uuid references auth.users(id) on delete set null,
 void_reason text check(char_length(btrim(void_reason)) between 1 and 300),
 check((voided_at is null and void_reason is null and voided_by is null) or (voided_at is not null and void_reason is not null))
);
alter table fandixd_finance53.entries enable row level security;
revoke all on all tables in schema fandixd_finance53 from public,anon,authenticated,service_role;
create index finance53_entries_date_idx on fandixd_finance53.entries(entry_date desc,id);
create function fandixd_finance53.list(p_from date,p_to date,p_direction text,p_state text,p_offset integer) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare result jsonb;
begin
 perform fandixd_chat50.confirmed_user('admin');
 if p_from is null or p_to is null or p_from<'2000-01-01' or p_to>'2100-12-31' or p_from>p_to or p_to-p_from>366 or p_direction is null or p_direction not in ('all','income','expense') or p_state is null or p_state not in ('all','active','voided') or p_offset is null or p_offset<0 or p_offset>100000 then raise exception 'invalid_filter' using errcode='22023';end if;
 with base as materialized (select * from fandixd_finance53.entries where entry_date between p_from and p_to),
 filtered as (select * from base where (p_direction='all' or direction=p_direction) and (p_state='all' or (p_state='active' and voided_at is null) or (p_state='voided' and voided_at is not null))),
 page as (select id,entry_date,direction,category,amount_idr,method,reference,description,created_at,voided_at,void_reason from filtered order by entry_date desc,created_at desc,id limit 25 offset p_offset),
 totals as (select coalesce(sum(amount_idr) filter(where direction='income' and voided_at is null),0) income,coalesce(sum(amount_idr) filter(where direction='expense' and voided_at is null),0) expense,count(*) filter(where voided_at is null) active,count(*) filter(where voided_at is not null) voided from base),
 orders_ref as (select count(*) filter(where payment_status='paid' and order_status<>'cancelled' and paid_at is not null and (paid_at at time zone 'Asia/Jakarta')::date between p_from and p_to) paid_count,
 coalesce(sum(amount_idr) filter(where payment_status='paid' and order_status<>'cancelled' and paid_at is not null and (paid_at at time zone 'Asia/Jakarta')::date between p_from and p_to),0) paid_nominal,
 count(*) filter(where payment_status in ('unpaid','pending') and order_status<>'cancelled' and (created_at at time zone 'Asia/Jakarta')::date between p_from and p_to) unpaid_count,
 coalesce(sum(amount_idr) filter(where payment_status in ('unpaid','pending') and order_status<>'cancelled' and (created_at at time zone 'Asia/Jakarta')::date between p_from and p_to),0) unpaid_nominal from public.fandixd_orders)
 select jsonb_build_object('count',(select count(*) from filtered),'rows',coalesce((select jsonb_agg(to_jsonb(page) order by entry_date desc,created_at desc,id) from page),'[]'::jsonb),
 'totals',(select to_jsonb(totals)||jsonb_build_object('net',income-expense) from totals),'orders_reference',(select to_jsonb(orders_ref) from orders_ref)) into result;
 return result;
end;$$;
create function fandixd_finance53.add(p_nonce uuid,p_date date,p_direction text,p_category text,p_amount bigint,p_method text,p_reference text,p_description text) returns jsonb
language plpgsql volatile security definer set search_path='' as $$
declare a uuid; r fandixd_finance53.entries%rowtype; ref text:=btrim(coalesce(p_reference,'')); descr text:=btrim(coalesce(p_description,''),E' \t\r\n'); inserted uuid;
begin
 a:=fandixd_chat50.confirmed_user('admin');
 if p_nonce is null or p_date is null or p_date<'2000-01-01' or p_date>(now() at time zone 'Asia/Jakarta')::date or p_direction is null or p_direction not in ('income','expense') or p_category is null or not ((p_direction='income' and p_category in ('services','topup','other_income')) or (p_direction='expense' and p_category in ('supplier','hosting','marketing','tools','refund','operations','other_expense'))) or p_amount is null or p_amount not between 1 and 1000000000000 or p_method is null or p_method not in ('cash','bank','ewallet','qris','other') or char_length(ref)>100 or char_length(descr) not between 1 and 300 then raise exception 'invalid_entry' using errcode='22023';end if;
 insert into fandixd_finance53.entries(client_nonce,entry_date,direction,category,amount_idr,method,reference,description,created_by) values(p_nonce,p_date,p_direction,p_category,p_amount,p_method,ref,descr,a) on conflict(client_nonce) do nothing returning id into inserted;
 if inserted is not null then return jsonb_build_object('id',inserted,'duplicate',false,'voided',false);end if;
 select * into r from fandixd_finance53.entries where client_nonce=p_nonce;
 if r.created_by is distinct from a or r.entry_date is distinct from p_date or r.direction is distinct from p_direction or r.category is distinct from p_category or r.amount_idr is distinct from p_amount or r.method is distinct from p_method or r.reference is distinct from ref or r.description is distinct from descr then raise exception 'nonce_conflict' using errcode='22023';end if;
 return jsonb_build_object('id',r.id,'duplicate',true,'voided',r.voided_at is not null);
end;$$;
create function fandixd_finance53.void(p_id uuid,p_reason text) returns jsonb
language plpgsql volatile security definer set search_path='' as $$
declare a uuid; r fandixd_finance53.entries%rowtype; reason text:=btrim(coalesce(p_reason,''),E' \t\r\n');
begin
 a:=fandixd_chat50.confirmed_user('admin');
 if p_id is null or char_length(reason) not between 1 and 300 then raise exception 'invalid_void' using errcode='22023';end if;
 select * into r from fandixd_finance53.entries where id=p_id for update;
 if not found then raise exception 'entry_not_found' using errcode='22023';end if;
 if r.voided_at is not null then return jsonb_build_object('voided',true,'duplicate',true);end if;
 update fandixd_finance53.entries set voided_at=clock_timestamp(),voided_by=a,void_reason=reason where id=p_id;
 return jsonb_build_object('voided',true,'duplicate',false);
end;$$;
revoke all on all functions in schema fandixd_finance53 from public,anon,authenticated,service_role;
grant execute on function fandixd_finance53.list(date,date,text,text,integer),fandixd_finance53.add(uuid,date,text,text,bigint,text,text,text),fandixd_finance53.void(uuid,text) to authenticated;
create function public.fandixd_finance53_list(p_from date,p_to date,p_direction text,p_state text,p_offset integer) returns jsonb language sql stable security invoker set search_path='' as $$select fandixd_finance53.list(p_from,p_to,p_direction,p_state,p_offset)$$;
create function public.fandixd_finance53_add(p_nonce uuid,p_date date,p_direction text,p_category text,p_amount bigint,p_method text,p_reference text,p_description text) returns jsonb language sql volatile security invoker set search_path='' as $$select fandixd_finance53.add(p_nonce,p_date,p_direction,p_category,p_amount,p_method,p_reference,p_description)$$;
create function public.fandixd_finance53_void(p_id uuid,p_reason text) returns jsonb language sql volatile security invoker set search_path='' as $$select fandixd_finance53.void(p_id,p_reason)$$;
revoke all on function public.fandixd_finance53_list(date,date,text,text,integer),public.fandixd_finance53_add(uuid,date,text,text,bigint,text,text,text),public.fandixd_finance53_void(uuid,text) from public,anon,authenticated,service_role;
grant execute on function public.fandixd_finance53_list(date,date,text,text,integer),public.fandixd_finance53_add(uuid,date,text,text,bigint,text,text,text),public.fandixd_finance53_void(uuid,text) to authenticated;
