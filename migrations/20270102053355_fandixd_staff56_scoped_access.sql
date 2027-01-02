-- Upgrade 56: delegated staff roles; the original super-admin allowlist stays untouched.
create schema fandixd_staff56;
revoke all on schema fandixd_staff56 from public,anon,authenticated,service_role;
grant usage on schema fandixd_staff56 to authenticated;
create table fandixd_staff56.grants(
 user_id uuid primary key references auth.users(id) on delete cascade,
 label text not null check(char_length(btrim(label)) between 1 and 80),
 role text not null check(role in ('finance','product','transactions','support')),
 active boolean not null default true,
 revision integer not null default 1 check(revision>0),
 updated_at timestamptz not null default clock_timestamp()
);
create table fandixd_staff56.audit(
 id bigint generated always as identity primary key,
 target uuid not null,
 actor uuid references auth.users(id) on delete set null,
 before_data jsonb,
 after_data jsonb not null,
 at timestamptz not null default clock_timestamp()
);
alter table fandixd_staff56.grants enable row level security;
alter table fandixd_staff56.audit enable row level security;
revoke all on all tables in schema fandixd_staff56 from public,anon,authenticated,service_role;
revoke all on all sequences in schema fandixd_staff56 from public,anon,authenticated,service_role;
create function fandixd_staff56.role() returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare u uuid:=auth.uid(); r text;
begin
 if u is null or coalesce(auth.jwt()->>'is_anonymous','false')<>'false' or not exists(select 1 from auth.users a where a.id=u and a.email_confirmed_at is not null and not a.is_anonymous and a.deleted_at is null) then raise exception 'authentication_required' using errcode='42501';end if;
 if public.fandixd_admin_is_allowed() then r:='super';else select role into r from fandixd_staff56.grants where user_id=u and active;end if;
 return jsonb_build_object('id',u,'role',coalesce(r,'none'));
end;$$;
create function fandixd_staff56.require_scope(p_scope text) returns uuid
language plpgsql stable security definer set search_path='' as $$
declare r jsonb:=fandixd_staff56.role();
begin
 if p_scope is null or p_scope not in ('finance','product','transactions','support','super') or r->>'role' not in ('super',p_scope) then raise exception 'scope_forbidden' using errcode='42501';end if;
 return (r->>'id')::uuid;
end;$$;
create function fandixd_staff56.list(p_offset integer) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
 perform fandixd_staff56.require_scope('super');
 if p_offset is null or p_offset not between 0 and 100000 then raise exception 'invalid_offset' using errcode='22023';end if;
 return jsonb_build_object('count',(select count(*) from fandixd_staff56.grants),'rows',coalesce((select jsonb_agg(to_jsonb(g) order by g.updated_at desc,g.user_id) from (select user_id,label,role,active,revision,updated_at from fandixd_staff56.grants order by updated_at desc,user_id limit 25 offset p_offset) g),'[]'::jsonb),'audit',coalesce((select jsonb_agg(to_jsonb(a) order by a.id desc) from (select id,target,before_data,after_data,at from fandixd_staff56.audit order by id desc limit 25) a),'[]'::jsonb));
end;$$;
create function fandixd_staff56.assign(p_user uuid,p_label text,p_role text,p_active boolean,p_expected integer) returns jsonb
language plpgsql volatile security definer set search_path='' as $$
declare a uuid:=fandixd_staff56.require_scope('super'); r fandixd_staff56.grants%rowtype; b jsonb; nm text:=btrim(p_label);
begin
 if p_user is null or p_user=a or nm is null or char_length(nm) not between 1 and 80 or p_role is null or p_role not in ('finance','product','transactions','support') or p_active is null or p_expected is null or p_expected<0 then raise exception 'invalid_grant' using errcode='22023';end if;
 if exists(select 1 from public.fandixd_admins where user_id=p_user) then raise exception 'super_protected' using errcode='42501';end if;
 if not exists(select 1 from auth.users u where u.id=p_user and u.email_confirmed_at is not null and not u.is_anonymous and u.deleted_at is null) then raise exception 'verified_account_required' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended(p_user::text,56));
 select * into r from fandixd_staff56.grants where user_id=p_user for update;
 if found then
  if r.revision<>p_expected then return jsonb_build_object('saved',false,'error','revision_conflict');end if;
  b:=to_jsonb(r);
  update fandixd_staff56.grants set label=nm,role=p_role,active=p_active,revision=revision+1,updated_at=clock_timestamp() where user_id=p_user returning * into r;
 else
  if p_expected<>0 or not p_active then return jsonb_build_object('saved',false,'error','revision_conflict');end if;
  insert into fandixd_staff56.grants(user_id,label,role,active) values(p_user,nm,p_role,true) returning * into r;
 end if;
 insert into fandixd_staff56.audit(target,actor,before_data,after_data) values(p_user,a,b,to_jsonb(r));
 return jsonb_build_object('saved',true,'revision',r.revision);
end;$$;
create function fandixd_staff56.orders(p_query text,p_offset integer) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare q text:=lower(btrim(coalesce(p_query,''))); d jsonb;
begin
 perform fandixd_staff56.require_scope('transactions');
 if char_length(q)>120 or p_offset is null or p_offset not between 0 and 100000 then raise exception 'invalid_filter' using errcode='22023';end if;
 with base as materialized(select id,order_number,service_name,amount_idr,order_status,payment_status,created_at,updated_at from public.fandixd_orders where topup_sku is null and (q='' or strpos(lower(coalesce(order_number,'')),q)>0 or strpos(lower(coalesce(service_name,'')),q)>0)),
 page as (select * from base order by created_at desc,id limit 25 offset p_offset)
 select jsonb_build_object('count',(select count(*) from base),'rows',(select coalesce(jsonb_agg(to_jsonb(page) order by created_at desc,id),'[]'::jsonb) from page)) into d;
 return d;
end;$$;
create function fandixd_staff56.advance(p_id uuid,p_expected timestamptz) returns jsonb
language plpgsql volatile security definer set search_path='' as $$
declare a uuid:=fandixd_staff56.require_scope('transactions'); o public.fandixd_orders%rowtype; nxt text;
begin
 if p_id is null or p_expected is null then raise exception 'invalid_order' using errcode='22023';end if;
 select * into o from public.fandixd_orders where id=p_id and topup_sku is null for update;
 if not found or o.updated_at is distinct from p_expected then return jsonb_build_object('saved',false);end if;
 if o.payment_status<>'paid' or o.order_status not in ('confirmed','in_progress','review') then raise exception 'not_eligible' using errcode='22023';end if;
 nxt:=case o.order_status when 'confirmed' then 'in_progress' when 'in_progress' then 'review' else 'completed' end;
 update public.fandixd_orders set order_status=nxt where id=p_id;
 insert into public.fandixd_admin_audit(admin_id,order_id,old_status,new_status) values(a,p_id,o.order_status,nxt);
 return jsonb_build_object('saved',true,'status',nxt);
end;$$;
revoke all on all functions in schema fandixd_staff56 from public,anon,authenticated,service_role;
grant execute on function fandixd_staff56.role(),fandixd_staff56.list(integer),fandixd_staff56.assign(uuid,text,text,boolean,integer),fandixd_staff56.orders(text,integer),fandixd_staff56.advance(uuid,timestamptz) to authenticated;
create function public.fandixd_staff56_role() returns jsonb language sql stable security invoker set search_path='' as $$select fandixd_staff56.role()$$;
create function public.fandixd_staff56_list(p_offset integer) returns jsonb language sql stable security invoker set search_path='' as $$select fandixd_staff56.list(p_offset)$$;
create function public.fandixd_staff56_assign(p_user uuid,p_label text,p_role text,p_active boolean,p_expected integer) returns jsonb language sql volatile security invoker set search_path='' as $$select fandixd_staff56.assign(p_user,p_label,p_role,p_active,p_expected)$$;
create function public.fandixd_staff56_orders(p_query text,p_offset integer) returns jsonb language sql stable security invoker set search_path='' as $$select fandixd_staff56.orders(p_query,p_offset)$$;
create function public.fandixd_staff56_advance(p_id uuid,p_expected timestamptz) returns jsonb language sql volatile security invoker set search_path='' as $$select fandixd_staff56.advance(p_id,p_expected)$$;
revoke all on function public.fandixd_staff56_role(),public.fandixd_staff56_list(integer),public.fandixd_staff56_assign(uuid,text,text,boolean,integer),public.fandixd_staff56_orders(text,integer),public.fandixd_staff56_advance(uuid,timestamptz) from public,anon,authenticated,service_role;
grant execute on function public.fandixd_staff56_role(),public.fandixd_staff56_list(integer),public.fandixd_staff56_assign(uuid,text,text,boolean,integer),public.fandixd_staff56_orders(text,integer),public.fandixd_staff56_advance(uuid,timestamptz) to authenticated;
CREATE OR REPLACE FUNCTION fandixd_chat50.inbox(p_scope text, p_state text, p_offset integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare u uuid:=(case when p_scope='admin' then fandixd_staff56.require_scope('support') else fandixd_chat50.confirmed_user(p_scope) end); total bigint; rows jsonb;
begin
 if p_state is null or p_state not in ('all','open','resolved') or p_offset is null or p_offset not between 0 and 100000 then raise exception 'invalid_filter' using errcode='22023';end if;
 select coalesce(sum(s.unread),0)::bigint into total from fandixd_chat50.thread_summaries(u,p_scope) s;
 select coalesce(jsonb_agg(to_jsonb(x) order by x.updated_at desc,x.id),'[]'::jsonb) into rows
 from(select s.* from fandixd_chat50.thread_summaries(u,p_scope) s where p_state='all' or s.state=p_state order by s.updated_at desc,s.id limit 21 offset p_offset) x;
 return jsonb_build_object('unread_total',total,'rows',rows);
end; $function$;

CREATE OR REPLACE FUNCTION fandixd_chat50.view_thread(p_scope text, p_thread uuid, p_before bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare u uuid:=(case when p_scope='admin' then fandixd_staff56.require_scope('support') else fandixd_chat50.confirmed_user(p_scope) end); tid uuid; summary jsonb; rows jsonb;
begin
 if p_before is not null and p_before<1 then raise exception 'invalid_cursor' using errcode='22023';end if;
 select t.id into tid from fandixd_chat50.threads t where
  (p_scope='admin' and t.id=p_thread) or (p_scope='member' and t.customer_id=u and (p_thread is null or t.id=p_thread));
 if tid is null then return null;end if;
 select to_jsonb(s) into summary from fandixd_chat50.thread_summaries(u,p_scope) s where s.id=tid;
 if summary is null then return null;end if;
 select coalesce(jsonb_agg(to_jsonb(x) order by x.id desc),'[]'::jsonb) into rows
 from(select m.id,m.sender_role,m.body,m.created_at from fandixd_chat50.messages m where m.thread_id=tid and (p_before is null or m.id<p_before) order by m.id desc limit 51) x;
 return jsonb_build_object('thread',summary,'rows',rows);
end; $function$;

CREATE OR REPLACE FUNCTION fandixd_chat50.send_message(p_scope text, p_thread uuid, p_nonce uuid, p_body text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare u uuid:=(case when p_scope='admin' then fandixd_staff56.require_scope('support') else fandixd_chat50.confirmed_user(p_scope) end); t fandixd_chat50.threads%rowtype; prior fandixd_chat50.messages%rowtype;
 clean text:=btrim(p_body,E' \t\r\n'); mid bigint;
begin
 if p_nonce is null or clean is null or char_length(clean) not between 1 and 2000 then raise exception 'invalid_message' using errcode='22023';end if;
 if p_scope='member' and p_thread is null then
  insert into fandixd_chat50.threads(customer_id) values(u) on conflict(customer_id) do nothing;
 end if;
 select * into t from fandixd_chat50.threads where
  (p_scope='admin' and id=p_thread) or (p_scope='member' and customer_id=u and (p_thread is null or id=p_thread)) for update;
 if not found then raise exception 'thread_not_found' using errcode='P0001';end if;
 select * into prior from fandixd_chat50.messages where thread_id=t.id and sender_role=p_scope and client_nonce=p_nonce;
 if found then
  if prior.sender_id is distinct from u or prior.body<>clean then raise exception 'nonce_conflict' using errcode='22023';end if;
  return jsonb_build_object('thread_id',t.id,'message_id',prior.id);
 end if;
 if p_scope='admin' and t.state<>'open' then raise exception 'thread_resolved' using errcode='P0001';end if;
 if (select count(*) from fandixd_chat50.messages m where m.sender_id=u and m.created_at>clock_timestamp()-interval '1 minute')>=(case when p_scope='member' then 12 else 30 end) then raise exception 'rate_limited' using errcode='P0001';end if;
 insert into fandixd_chat50.messages(thread_id,sender_id,sender_role,client_nonce,body) values(t.id,u,p_scope,p_nonce,clean) returning id into mid;
 update fandixd_chat50.threads set last_message_id=mid,state='open',resolved_at=null,updated_at=clock_timestamp() where id=t.id;
 return jsonb_build_object('thread_id',t.id,'message_id',mid);
end; $function$;

CREATE OR REPLACE FUNCTION fandixd_chat50.mark_read(p_scope text, p_thread uuid, p_through bigint)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare u uuid:=(case when p_scope='admin' then fandixd_staff56.require_scope('support') else fandixd_chat50.confirmed_user(p_scope) end); tid uuid;
begin
 if p_thread is null or p_through is null or p_through<1 then raise exception 'invalid_cursor' using errcode='22023';end if;
 select t.id into tid from fandixd_chat50.threads t where t.id=p_thread and (p_scope='admin' or t.customer_id=u);
 if tid is null or not exists(select 1 from fandixd_chat50.messages m where m.thread_id=tid and m.id=p_through) then return false;end if;
 insert into fandixd_chat50.read_cursors(thread_id,reader_id,last_read_id) values(tid,u,p_through)
 on conflict(thread_id,reader_id) do update set last_read_id=greatest(fandixd_chat50.read_cursors.last_read_id,excluded.last_read_id),read_at=clock_timestamp();
 return true;
end; $function$;

CREATE OR REPLACE FUNCTION fandixd_chat50.resolve(p_thread uuid, p_expected_last bigint)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare u uuid:=fandixd_staff56.require_scope('support'); t fandixd_chat50.threads%rowtype;
begin
 if p_thread is null or p_expected_last is null or p_expected_last<1 then raise exception 'invalid_thread' using errcode='22023';end if;
 select * into t from fandixd_chat50.threads where id=p_thread for update;
 if not found or t.last_message_id<>p_expected_last then return false;end if;
 if t.state='resolved' then return true;end if;
 update fandixd_chat50.threads set state='resolved',resolved_at=clock_timestamp(),updated_at=clock_timestamp() where id=t.id;
 return true;
end; $function$;

CREATE OR REPLACE FUNCTION fandixd_finance53.list(p_from date, p_to date, p_direction text, p_state text, p_offset integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare result jsonb;
begin
 perform fandixd_staff56.require_scope('finance');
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
end;$function$;

CREATE OR REPLACE FUNCTION fandixd_finance53.add(p_nonce uuid, p_date date, p_direction text, p_category text, p_amount bigint, p_method text, p_reference text, p_description text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare a uuid; r fandixd_finance53.entries%rowtype; ref text:=btrim(coalesce(p_reference,'')); descr text:=btrim(coalesce(p_description,''),E' \t\r\n'); inserted uuid;
begin
 a:=fandixd_staff56.require_scope('finance');
 if p_nonce is null or p_date is null or p_date<'2000-01-01' or p_date>(now() at time zone 'Asia/Jakarta')::date or p_direction is null or p_direction not in ('income','expense') or p_category is null or not ((p_direction='income' and p_category in ('services','topup','other_income')) or (p_direction='expense' and p_category in ('supplier','hosting','marketing','tools','refund','operations','other_expense'))) or p_amount is null or p_amount not between 1 and 1000000000000 or p_method is null or p_method not in ('cash','bank','ewallet','qris','other') or char_length(ref)>100 or char_length(descr) not between 1 and 300 then raise exception 'invalid_entry' using errcode='22023';end if;
 insert into fandixd_finance53.entries(client_nonce,entry_date,direction,category,amount_idr,method,reference,description,created_by) values(p_nonce,p_date,p_direction,p_category,p_amount,p_method,ref,descr,a) on conflict(client_nonce) do nothing returning id into inserted;
 if inserted is not null then return jsonb_build_object('id',inserted,'duplicate',false,'voided',false);end if;
 select * into r from fandixd_finance53.entries where client_nonce=p_nonce;
 if r.created_by is distinct from a or r.entry_date is distinct from p_date or r.direction is distinct from p_direction or r.category is distinct from p_category or r.amount_idr is distinct from p_amount or r.method is distinct from p_method or r.reference is distinct from ref or r.description is distinct from descr then raise exception 'nonce_conflict' using errcode='22023';end if;
 return jsonb_build_object('id',r.id,'duplicate',true,'voided',r.voided_at is not null);
end;$function$;

CREATE OR REPLACE FUNCTION fandixd_finance53.void(p_id uuid, p_reason text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare a uuid; r fandixd_finance53.entries%rowtype; reason text:=btrim(coalesce(p_reason,''),E' \t\r\n');
begin
 a:=fandixd_staff56.require_scope('finance');
 if p_id is null or char_length(reason) not between 1 and 300 then raise exception 'invalid_void' using errcode='22023';end if;
 select * into r from fandixd_finance53.entries where id=p_id for update;
 if not found then raise exception 'entry_not_found' using errcode='22023';end if;
 if r.voided_at is not null then return jsonb_build_object('voided',true,'duplicate',true);end if;
 update fandixd_finance53.entries set voided_at=clock_timestamp(),voided_by=a,void_reason=reason where id=p_id;
 return jsonb_build_object('voided',true,'duplicate',false);
end;$function$;

CREATE OR REPLACE FUNCTION fandixd_finance53.report54(p_from date, p_to date, p_group text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare result jsonb;
begin
 perform fandixd_staff56.require_scope('finance');
 if p_from is null or p_to is null or p_from<'2000-01-01' or p_to>(now() at time zone 'Asia/Jakarta')::date or p_to<p_from or p_to-p_from>1830 or p_group is null or p_group not in ('day','week','month','year') or (p_group='day' and p_to-p_from>366) then raise exception 'invalid_period' using errcode='22023'; end if;
 with base as materialized (
  select entry_date,direction,category,amount_idr
  from fandixd_finance53.entries where entry_date between p_from and p_to and voided_at is null
 ), buckets as (
  select greatest(g::date,p_from) as period_start,least((g+case p_group when 'day' then interval '1 day' when 'week' then interval '1 week' when 'month' then interval '1 month' else interval '1 year' end)::date-1,p_to) as period_end,g::date as bucket
  from generate_series(date_trunc(p_group,p_from::timestamp),date_trunc(p_group,p_to::timestamp),case p_group when 'day' then interval '1 day' when 'week' then interval '1 week' when 'month' then interval '1 month' else interval '1 year' end) g
 ), sums as (
   select date_trunc(p_group,entry_date::timestamp)::date bucket,coalesce(sum(amount_idr) filter(where direction='income'),0) income,coalesce(sum(amount_idr) filter(where direction='expense'),0) expense,count(*) entries from base group by 1
 ), series as (
   select b.period_start,b.period_end,coalesce(s.income,0) income,coalesce(s.expense,0) expense,coalesce(s.income,0)-coalesce(s.expense,0) net,coalesce(s.entries,0) entries from buckets b left join sums s on s.bucket=b.bucket
 ), totals as (
   select coalesce(sum(amount_idr) filter(where direction='income'),0) income,coalesce(sum(amount_idr) filter(where direction='expense'),0) expense,count(*) entries from base
 ), category_totals as (
   select direction,category,sum(amount_idr) amount,count(*) entries from base group by direction,category
 )
 select jsonb_build_object('from',p_from,'to',p_to,'group',p_group,'totals',(select to_jsonb(totals)||jsonb_build_object('net',income-expense) from totals),'series',(select coalesce(jsonb_agg(to_jsonb(series) order by period_start),'[]'::jsonb) from series),'categories',(select coalesce(jsonb_agg(to_jsonb(category_totals) order by direction,amount desc,category),'[]'::jsonb) from category_totals)) into result;
 return result;
end;$function$;

CREATE OR REPLACE FUNCTION fandixd_stock55.list(p_query text, p_filter text, p_offset integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare q text:=lower(btrim(coalesce(p_query,''))); result jsonb;
begin
 perform fandixd_staff56.require_scope('product');
 if char_length(q)>120 or p_filter is null or p_filter not in ('all','available','low','empty','archived') or p_offset is null or p_offset not between 0 and 100000 then raise exception 'invalid_filter' using errcode='22023';end if;
 with base as materialized(
 select id,sku,name,category,quantity,threshold,active,revision,updated_at,case when not active then 'archived' when quantity=0 then 'empty' when quantity<=threshold then 'low' else 'available' end status from fandixd_stock55.products
 ), filtered as (select * from base where (q='' or strpos(lower(sku),q)>0 or strpos(lower(name),q)>0) and (p_filter='all' or status=p_filter)),
 page as (select * from filtered order by case status when 'empty' then 0 when 'low' then 1 when 'available' then 2 else 3 end,sku limit 25 offset p_offset),
 stats as (select count(*) total,count(*) filter(where status='available') available,count(*) filter(where status='low') low,count(*) filter(where status='empty') empty,count(*) filter(where status='archived') archived from base)
 select jsonb_build_object('count',(select count(*) from filtered),'stats',(select to_jsonb(stats) from stats),'rows',(select coalesce(jsonb_agg(to_jsonb(page) order by case status when 'empty' then 0 when 'low' then 1 when 'available' then 2 else 3 end,sku),'[]'::jsonb) from page)) into result;
 return result;
end;$function$;

CREATE OR REPLACE FUNCTION fandixd_stock55.history(p_id uuid, p_offset integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare result jsonb;
begin
 perform fandixd_staff56.require_scope('product');
 if p_id is null or p_offset is null or p_offset not between 0 and 100000 then raise exception 'invalid_history' using errcode='22023';end if;
 if not exists(select 1 from fandixd_stock55.products where id=p_id) then raise exception 'unknown_product' using errcode='22023';end if;
 select jsonb_build_object('count',(select count(*) from fandixd_stock55.events where product_id=p_id),'rows',coalesce((select jsonb_agg(to_jsonb(e) order by id desc) from (select id,action,reason,created_at,before_data,after_data from fandixd_stock55.events where product_id=p_id order by id desc limit 25 offset p_offset)e),'[]'::jsonb)) into result;
 return result;
end;$function$;

CREATE OR REPLACE FUNCTION fandixd_stock55.apply(p_nonce uuid, p_action text, p_id uuid, p_expected integer, p_sku text, p_name text, p_category text, p_threshold integer, p_active boolean, p_delta integer, p_reason text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare a uuid; r fandixd_stock55.products%rowtype; old_data jsonb; new_data jsonb; req jsonb; prev fandixd_stock55.events%rowtype; sk text:=upper(btrim(p_sku)); nm text:=btrim(p_name); why text:=btrim(p_reason);
begin
 a:=fandixd_staff56.require_scope('product');
 if p_nonce is null or p_action is null or p_action not in ('create','settings','adjust') or why is null or char_length(why) not between 1 and 200 then raise exception 'invalid_action' using errcode='22023';end if;
 req:=jsonb_build_object('action',p_action,'id',p_id,'expected',p_expected,'sku',sk,'name',nm,'category',p_category,'threshold',p_threshold,'active',p_active,'delta',p_delta,'reason',why);
 perform pg_advisory_xact_lock(hashtextextended(p_nonce::text,55));
 select * into prev from fandixd_stock55.events where nonce=p_nonce;
 if found then
  if prev.actor is distinct from a or prev.request is distinct from req then raise exception 'nonce_conflict' using errcode='22023';end if;
  return jsonb_build_object('saved',true,'duplicate',true,'id',prev.product_id);
 end if;
 if p_action='create' then
  if p_id is not null or p_expected is distinct from 0 or sk is null or sk !~ '^[A-Z0-9][A-Z0-9_-]{1,39}$' or nm is null or char_length(nm) not between 1 and 120 or p_category is null or p_category not in ('license','voucher','template','digital','other') or p_threshold is null or p_threshold not between 0 and 1000000 or p_active is distinct from true or p_delta is distinct from 0 then raise exception 'invalid_product' using errcode='22023';end if;
  insert into fandixd_stock55.products(sku,name,category,threshold) values(sk,nm,p_category,p_threshold) on conflict(sku) do nothing returning * into r;
  if not found then return jsonb_build_object('saved',false,'error','sku_exists');end if;
 else
  if p_id is null or p_expected is null or p_expected<1 or p_sku is not null then raise exception 'invalid_revision' using errcode='22023';end if;
  select * into r from fandixd_stock55.products where id=p_id for update;
  if not found then raise exception 'unknown_product' using errcode='22023';end if;
  if r.revision<>p_expected then return jsonb_build_object('saved',false,'error','revision_conflict');end if;
  old_data:=to_jsonb(r)-'created_at'-'updated_at';
  if p_action='settings' then
   if nm is null or char_length(nm) not between 1 and 120 or p_category is null or p_category not in ('license','voucher','template','digital','other') or p_threshold is null or p_threshold not between 0 and 1000000 or p_active is null or p_delta is distinct from 0 then raise exception 'invalid_product' using errcode='22023';end if;
   update fandixd_stock55.products set name=nm,category=p_category,threshold=p_threshold,active=p_active,revision=revision+1,updated_at=clock_timestamp() where id=p_id returning * into r;
  else
   if not r.active or p_name is not null or p_category is not null or p_threshold is not null or p_active is not null or p_delta is null or p_delta=0 or p_delta not between -1000000 and 1000000 or r.quantity+p_delta not between 0 and 1000000 then raise exception 'invalid_stock' using errcode='22023';end if;
   update fandixd_stock55.products set quantity=quantity+p_delta,revision=revision+1,updated_at=clock_timestamp() where id=p_id returning * into r;
  end if;
 end if;
 new_data:=to_jsonb(r)-'created_at'-'updated_at';
 insert into fandixd_stock55.events(nonce,product_id,actor,action,request,before_data,after_data,reason) values(p_nonce,r.id,a,p_action,req,old_data,new_data,why);
 return jsonb_build_object('saved',true,'duplicate',false,'id',r.id);
end;$function$;
