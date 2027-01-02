-- Upgrade 55: private manual inventory; independent of checkout and supplier stock.
create schema fandixd_stock55;
revoke all on schema fandixd_stock55 from public,anon,authenticated,service_role;
grant usage on schema fandixd_stock55 to authenticated;
create table fandixd_stock55.products(
 id uuid primary key default gen_random_uuid(),
 sku text not null unique check(sku ~ '^[A-Z0-9][A-Z0-9_-]{1,39}$'),
 name text not null check(char_length(btrim(name)) between 1 and 120),
 category text not null check(category in ('license','voucher','template','digital','other')),
 quantity integer not null default 0 check(quantity between 0 and 1000000),
 threshold integer not null default 5 check(threshold between 0 and 1000000),
 active boolean not null default true,
 revision integer not null default 1 check(revision>0),
 created_at timestamptz not null default clock_timestamp(),
 updated_at timestamptz not null default clock_timestamp()
);
create table fandixd_stock55.events(
 id bigint generated always as identity primary key,
 nonce uuid not null unique,
 product_id uuid not null references fandixd_stock55.products(id),
 actor uuid references auth.users(id) on delete set null,
 action text not null check(action in ('create','settings','adjust')),
 request jsonb not null,
 before_data jsonb,
 after_data jsonb not null,
 reason text not null check(char_length(btrim(reason)) between 1 and 200),
 created_at timestamptz not null default clock_timestamp()
);
create index stock55_events_product_idx on fandixd_stock55.events(product_id,id desc);
alter table fandixd_stock55.products enable row level security;
alter table fandixd_stock55.events enable row level security;
revoke all on all tables in schema fandixd_stock55 from public,anon,authenticated,service_role;
revoke all on all sequences in schema fandixd_stock55 from public,anon,authenticated,service_role;
create function fandixd_stock55.list(p_query text,p_filter text,p_offset integer) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare q text:=lower(btrim(coalesce(p_query,''))); result jsonb;
begin
 perform fandixd_chat50.confirmed_user('admin');
 if char_length(q)>120 or p_filter is null or p_filter not in ('all','available','low','empty','archived') or p_offset is null or p_offset not between 0 and 100000 then raise exception 'invalid_filter' using errcode='22023';end if;
 with base as materialized(
 select id,sku,name,category,quantity,threshold,active,revision,updated_at,case when not active then 'archived' when quantity=0 then 'empty' when quantity<=threshold then 'low' else 'available' end status from fandixd_stock55.products
 ), filtered as (select * from base where (q='' or strpos(lower(sku),q)>0 or strpos(lower(name),q)>0) and (p_filter='all' or status=p_filter)),
 page as (select * from filtered order by case status when 'empty' then 0 when 'low' then 1 when 'available' then 2 else 3 end,sku limit 25 offset p_offset),
 stats as (select count(*) total,count(*) filter(where status='available') available,count(*) filter(where status='low') low,count(*) filter(where status='empty') empty,count(*) filter(where status='archived') archived from base)
 select jsonb_build_object('count',(select count(*) from filtered),'stats',(select to_jsonb(stats) from stats),'rows',(select coalesce(jsonb_agg(to_jsonb(page) order by case status when 'empty' then 0 when 'low' then 1 when 'available' then 2 else 3 end,sku),'[]'::jsonb) from page)) into result;
 return result;
end;$$;
create function fandixd_stock55.history(p_id uuid,p_offset integer) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare result jsonb;
begin
 perform fandixd_chat50.confirmed_user('admin');
 if p_id is null or p_offset is null or p_offset not between 0 and 100000 then raise exception 'invalid_history' using errcode='22023';end if;
 if not exists(select 1 from fandixd_stock55.products where id=p_id) then raise exception 'unknown_product' using errcode='22023';end if;
 select jsonb_build_object('count',(select count(*) from fandixd_stock55.events where product_id=p_id),'rows',coalesce((select jsonb_agg(to_jsonb(e) order by id desc) from (select id,action,reason,created_at,before_data,after_data from fandixd_stock55.events where product_id=p_id order by id desc limit 25 offset p_offset)e),'[]'::jsonb)) into result;
 return result;
end;$$;
create function fandixd_stock55.apply(p_nonce uuid,p_action text,p_id uuid,p_expected integer,p_sku text,p_name text,p_category text,p_threshold integer,p_active boolean,p_delta integer,p_reason text) returns jsonb
language plpgsql volatile security definer set search_path='' as $$
declare a uuid; r fandixd_stock55.products%rowtype; old_data jsonb; new_data jsonb; req jsonb; prev fandixd_stock55.events%rowtype; sk text:=upper(btrim(p_sku)); nm text:=btrim(p_name); why text:=btrim(p_reason);
begin
 a:=fandixd_chat50.confirmed_user('admin');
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
end;$$;
revoke all on all functions in schema fandixd_stock55 from public,anon,authenticated,service_role;
grant execute on function fandixd_stock55.list(text,text,integer),fandixd_stock55.history(uuid,integer),fandixd_stock55.apply(uuid,text,uuid,integer,text,text,text,integer,boolean,integer,text) to authenticated;
create function public.fandixd_stock55_list(p_query text,p_filter text,p_offset integer) returns jsonb language sql stable security invoker set search_path='' as $$select fandixd_stock55.list(p_query,p_filter,p_offset)$$;
create function public.fandixd_stock55_history(p_id uuid,p_offset integer) returns jsonb language sql stable security invoker set search_path='' as $$select fandixd_stock55.history(p_id,p_offset)$$;
create function public.fandixd_stock55_apply(p_nonce uuid,p_action text,p_id uuid,p_expected integer,p_sku text,p_name text,p_category text,p_threshold integer,p_active boolean,p_delta integer,p_reason text) returns jsonb language sql volatile security invoker set search_path='' as $$select fandixd_stock55.apply(p_nonce,p_action,p_id,p_expected,p_sku,p_name,p_category,p_threshold,p_active,p_delta,p_reason)$$;
revoke all on function public.fandixd_stock55_list(text,text,integer),public.fandixd_stock55_history(uuid,integer),public.fandixd_stock55_apply(uuid,text,uuid,integer,text,text,text,integer,boolean,integer,text) from public,anon,authenticated,service_role;
grant execute on function public.fandixd_stock55_list(text,text,integer),public.fandixd_stock55_history(uuid,integer),public.fandixd_stock55_apply(uuid,text,uuid,integer,text,text,text,integer,boolean,integer,text) to authenticated;