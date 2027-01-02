-- Upgrade 52. Additive CRM for verified registered accounts only.
create schema fandixd_crm52;
revoke all on schema fandixd_crm52 from public,anon,authenticated,service_role;
grant usage on schema fandixd_crm52 to authenticated;
create table fandixd_crm52.customer_meta(
 customer_id uuid primary key references auth.users(id) on delete cascade,
 vip boolean not null default false,
 followup date,
 revision integer not null default 0 check(revision>=0),
 updated_at timestamptz not null default now()
);
create table fandixd_crm52.notes(
 id bigint generated always as identity primary key,
 customer_id uuid not null references auth.users(id) on delete cascade,
 admin_id uuid references auth.users(id) on delete set null,
 body text not null check(char_length(btrim(body)) between 1 and 1000),
 created_at timestamptz not null default clock_timestamp()
);
alter table fandixd_crm52.customer_meta enable row level security;
alter table fandixd_crm52.notes enable row level security;
revoke all on all tables in schema fandixd_crm52 from public,anon,authenticated,service_role;
revoke all on all sequences in schema fandixd_crm52 from public,anon,authenticated,service_role;
create index crm52_notes_customer_idx on fandixd_crm52.notes(customer_id,id desc);
-- Explicitly private view, accessed only by authorized definer functions.
create view fandixd_crm52.customers as
select p.user_id id,p.display_name,u.email,p.created_at,
 coalesce(m.vip,false) vip,m.followup,coalesce(m.revision,0) revision,
 coalesce(o.orders,0) orders,coalesce(o.paid,0) paid,coalesce(o.paid_idr,0) paid_idr,o.last_order,
 t.state chat_state,t.updated_at chat_at,
 case when coalesce(m.vip,false) then 'vip' when coalesce(o.paid,0)>=2 then 'loyal' when coalesce(o.paid,0)=1 then 'active' else 'new' end segment
from public.fandixd_customer41_profiles p
join auth.users u on u.id=p.user_id
left join fandixd_crm52.customer_meta m on m.customer_id=p.user_id
left join lateral (select count(*) orders,count(*) filter(where payment_status='paid' and order_status<>'cancelled') paid,
 sum(amount_idr) filter(where payment_status='paid' and order_status<>'cancelled') paid_idr,max(created_at) last_order
 from public.fandixd_orders where customer_43_id=p.user_id) o on true
left join fandixd_chat50.threads t on t.customer_id=p.user_id
where u.email_confirmed_at is not null and not u.is_anonymous and u.deleted_at is null
 and not exists(select 1 from public.fandixd_admins a where a.user_id=p.user_id);
revoke all on fandixd_crm52.customers from public,anon,authenticated,service_role;
create function fandixd_crm52.list(p_query text,p_filter text,p_offset integer) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare result jsonb;
begin
 perform fandixd_chat50.confirmed_user('admin');
 if p_query is null or char_length(p_query)>120 or p_filter is null or p_filter not in ('all','new','active','loyal','vip','followup') or p_offset is null or p_offset<0 or p_offset>100000 then raise exception 'invalid_filter' using errcode='22023'; end if;
 with base as materialized (select * from fandixd_crm52.customers), filtered as (
 select * from base where (p_filter='all' or segment=p_filter or (p_filter='followup' and followup<=(now() at time zone 'Asia/Jakarta')::date))
 and (btrim(p_query)='' or strpos(lower(display_name),lower(btrim(p_query)))>0 or strpos(lower(email),lower(btrim(p_query)))>0)
 ), page as (select id,display_name,created_at,segment,orders,paid,paid_idr,last_order,chat_state,chat_at,followup from filtered order by created_at desc,id limit 25 offset p_offset)
 select jsonb_build_object('count',(select count(*) from filtered),'rows',coalesce((select jsonb_agg(to_jsonb(page) order by created_at desc,id) from page),'[]'::jsonb),
 'stats',(select jsonb_build_object('total',count(*),'new',count(*) filter(where segment='new'),'active',count(*) filter(where segment='active'),'loyal',count(*) filter(where segment='loyal'),'vip',count(*) filter(where segment='vip'),'followup',count(*) filter(where followup<=(now() at time zone 'Asia/Jakarta')::date)) from base)) into result;
 return result;
end; $$;
create function fandixd_crm52.detail(p_customer uuid,p_orders integer,p_chat integer,p_notes integer) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare c fandixd_crm52.customers%rowtype; result jsonb;
begin
 perform fandixd_chat50.confirmed_user('admin');
 if p_customer is null or p_orders is null or p_chat is null or p_notes is null or least(p_orders,p_chat,p_notes)<0 or greatest(p_orders,p_chat,p_notes)>100000 then raise exception 'invalid_page' using errcode='22023';end if;
 select * into c from fandixd_crm52.customers where id=p_customer;
 if not found then raise exception 'customer_not_found' using errcode='22023'; end if;
 select jsonb_build_object('customer',to_jsonb(c),
 'orders',coalesce((select jsonb_agg(to_jsonb(x) order by created_at desc,id) from (select id,order_number,service_name,amount_idr,order_status,payment_status,created_at from public.fandixd_orders where customer_43_id=p_customer order by created_at desc,id limit 21 offset p_orders)x),'[]'::jsonb),
 'chat',coalesce((select jsonb_agg(to_jsonb(x) order by id desc) from (select m.id,m.sender_role,m.body,m.created_at from fandixd_chat50.messages m join fandixd_chat50.threads t on t.id=m.thread_id where t.customer_id=p_customer order by m.id desc limit 21 offset p_chat)x),'[]'::jsonb),
 'notes',coalesce((select jsonb_agg(to_jsonb(x) order by id desc) from (select id,body,created_at from fandixd_crm52.notes where customer_id=p_customer order by id desc limit 21 offset p_notes)x),'[]'::jsonb)) into result;
 return result;
end; $$;
create function fandixd_crm52.save(p_customer uuid,p_revision integer,p_vip boolean,p_followup date,p_note text) returns jsonb
language plpgsql volatile security definer set search_path='' as $$
declare a uuid; v integer; n text:=btrim(coalesce(p_note,''),E' \t\r\n');
begin
 a:=fandixd_chat50.confirmed_user('admin');
 if p_customer is null or p_revision is null or p_revision<0 or p_vip is null or char_length(n)>1000 or (p_followup is not null and (p_followup<'2000-01-01' or p_followup>'2100-12-31')) then raise exception 'invalid_input' using errcode='22023';end if;
 if not exists(select 1 from fandixd_crm52.customers where id=p_customer) then raise exception 'customer_not_found' using errcode='22023';end if;
 insert into fandixd_crm52.customer_meta(customer_id) values(p_customer) on conflict do nothing;
 select revision into v from fandixd_crm52.customer_meta where customer_id=p_customer for update;
 if v<>p_revision then return jsonb_build_object('saved',false,'revision',v);end if;
 update fandixd_crm52.customer_meta set vip=p_vip,followup=p_followup,revision=v+1,updated_at=clock_timestamp() where customer_id=p_customer;
 if n<>'' then insert into fandixd_crm52.notes(customer_id,admin_id,body) values(p_customer,a,n);end if;
 return jsonb_build_object('saved',true,'revision',v+1);
end; $$;
revoke all on all functions in schema fandixd_crm52 from public,anon,authenticated,service_role;
grant execute on function fandixd_crm52.list(text,text,integer),fandixd_crm52.detail(uuid,integer,integer,integer),fandixd_crm52.save(uuid,integer,boolean,date,text) to authenticated;
create function public.fandixd_crm52_list(p_query text,p_filter text,p_offset integer) returns jsonb language sql stable security invoker set search_path='' as $$select fandixd_crm52.list(p_query,p_filter,p_offset)$$;
create function public.fandixd_crm52_detail(p_customer uuid,p_orders integer,p_chat integer,p_notes integer) returns jsonb language sql stable security invoker set search_path='' as $$select fandixd_crm52.detail(p_customer,p_orders,p_chat,p_notes)$$;
create function public.fandixd_crm52_save(p_customer uuid,p_revision integer,p_vip boolean,p_followup date,p_note text) returns jsonb language sql volatile security invoker set search_path='' as $$select fandixd_crm52.save(p_customer,p_revision,p_vip,p_followup,p_note)$$;
revoke all on function public.fandixd_crm52_list(text,text,integer),public.fandixd_crm52_detail(uuid,integer,integer,integer),public.fandixd_crm52_save(uuid,integer,boolean,date,text) from public,anon,authenticated,service_role;
grant execute on function public.fandixd_crm52_list(text,text,integer),public.fandixd_crm52_detail(uuid,integer,integer,integer),public.fandixd_crm52_save(uuid,integer,boolean,date,text) to authenticated;
