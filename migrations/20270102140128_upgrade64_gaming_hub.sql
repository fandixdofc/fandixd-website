-- Gaming Hub: metadata, private account preferences and partner campaign references.
-- Does not change Omnisaku checkout, existing top-up pricing or order status.
create schema fandixd_gaming64;
revoke all on schema fandixd_gaming64 from public,anon,authenticated;
grant usage on schema fandixd_gaming64 to anon,authenticated;
create table fandixd_gaming64.games(name text primary key,featured boolean not null default false);
insert into fandixd_gaming64.games(name) values ('Mobile Legends'),('Free Fire'),('PUBG Mobile'),('Honor of Kings'),('Genshin Impact'),('Roblox'),('Call of Duty Mobile'),('Valorant'),('Honkai: Star Rail'),('eFootball');
create table fandixd_gaming64.favorites(user_id uuid references auth.users(id) on delete cascade,game text references fandixd_gaming64.games(name),created_at timestamptz not null default now(),primary key(user_id,game));
create index gaming64_favorites_game on fandixd_gaming64.favorites(game);
create table fandixd_gaming64.notes(user_id uuid references auth.users(id) on delete cascade,reference text check(reference ~ '^[A-Za-z0-9._-]{3,80}$'),game text not null references fandixd_gaming64.games(name),created_at timestamptz not null default now(),primary key(user_id,reference));
create table fandixd_gaming64.campaigns(variant text primary key check(variant ~ '^[0-9]{1,12}$'),price integer not null check(price between 1 and 1000000000),starts_at timestamptz not null,ends_at timestamptz not null,enabled boolean not null default false,updated_at timestamptz not null default now(),updated_by uuid references auth.users(id) on delete set null,check(ends_at>starts_at and ends_at<=starts_at+interval '30 days'));
alter table fandixd_gaming64.games enable row level security;
alter table fandixd_gaming64.favorites enable row level security;
alter table fandixd_gaming64.notes enable row level security;
alter table fandixd_gaming64.campaigns enable row level security;
revoke all on all tables in schema fandixd_gaming64 from public,anon,authenticated;

-- Same 8h freshness gate as the original storefront. Never expose raw cache.
create function fandixd_gaming64.catalog() returns table(variant text,game text,region text,label text,price integer,valid_until timestamptz)
language sql stable security definer set search_path='' as $$
 with rows as (
  select g->>'name' game,grp->>0 region,string_to_array(row,'|') bits,c.synced_at+interval '8 hours' valid_until
  from public.fandixd_omni_cache c cross join lateral jsonb_array_elements(c.snapshot->'games') g
  cross join lateral jsonb_array_elements(g->'groups') grp cross join lateral regexp_split_to_table(grp->>1,E'\\n') row
  where c.synced_at>now()-interval '8 hours' and c.synced_at<=now()+interval '5 minutes' and not c.paused
 ), clean as (
 select bits[1] variant,game,region,bits[2] label,case when bits[3] ~ '^[0-9]{1,9}$|^1000000000$' then bits[3]::integer end price,valid_until
 from rows where cardinality(bits)=3 and bits[1] ~ '^[0-9]{1,12}$' and length(bits[2]) between 1 and 180 and length(region) between 1 and 50
 )
 select c.variant,c.game,c.region,c.label,c.price,c.valid_until from clean c join fandixd_gaming64.games g on g.name=c.game
 where c.price>0 and c.price<=1000000000
$$;
create function fandixd_gaming64.public_data() returns jsonb language sql stable security definer set search_path='' as $$
 with cat as (select * from fandixd_gaming64.catalog()), pop as(select game,count(*) n from fandixd_gaming64.favorites group by game having count(*)>=3)
 select jsonb_build_object('server_now',now(),
 'games',coalesce((select jsonb_agg(jsonb_build_object('name',g.name,'featured',g.featured,'popular',p.n is not null,'available',exists(select 1 from cat c where c.game=g.name)) order by g.featured desc,p.n desc nulls last,g.name) from fandixd_gaming64.games g left join pop p on p.game=g.name),'[]'::jsonb),
 'sales',coalesce((select jsonb_agg(jsonb_build_object('variant',c.variant,'game',c.game,'region',c.region,'label',c.label,'price',c.price,'ends_at',least(s.ends_at,c.valid_until)) order by s.ends_at,c.variant) from (select * from fandixd_gaming64.campaigns where enabled and starts_at<=now() and ends_at>now() order by ends_at limit 100)s join cat c on c.variant=s.variant and c.price=s.price),'[]'::jsonb))
$$;
create function fandixd_gaming64.member_data(p_offset integer) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare u uuid:=fandixd_loyalty45.member_id();
begin
 if p_offset is null or p_offset not between 0 and 100000 then raise exception 'invalid_offset' using errcode='22023';end if;
 return jsonb_build_object('favorites',coalesce((select jsonb_agg(game order by game) from fandixd_gaming64.favorites where user_id=u),'[]'::jsonb),
 'notes',coalesce((select jsonb_agg(to_jsonb(t) order by t.created_at desc,t.reference) from (select reference,game,created_at from fandixd_gaming64.notes where user_id=u order by created_at desc,reference limit 100)t),'[]'::jsonb),
 'orders',coalesce((select jsonb_agg(to_jsonb(t) order by t.created_at desc,t.order_number) from (select order_number,service_name,amount_idr,payment_status,order_status,created_at from public.fandixd_orders where customer_43_id=u and topup_sku is not null order by created_at desc,order_number limit 21 offset p_offset)t),'[]'::jsonb));
end $$;
create function fandixd_gaming64.favorite(p_game text,p_value boolean) returns boolean language plpgsql security definer set search_path='' as $$
declare u uuid:=fandixd_loyalty45.member_id();
begin
 if p_value is null or not exists(select 1 from fandixd_gaming64.games where name=p_game) then raise exception 'invalid_game' using errcode='22023';end if;
 if p_value then insert into fandixd_gaming64.favorites(user_id,game) values(u,p_game) on conflict do nothing;
 else delete from fandixd_gaming64.favorites where user_id=u and game=p_game;end if;return true;
end $$;
create function fandixd_gaming64.note(p_reference text,p_game text,p_delete boolean) returns boolean language plpgsql security definer set search_path='' as $$
declare u uuid:=fandixd_loyalty45.member_id();
begin
 if p_reference is null or p_reference !~ '^[A-Za-z0-9._-]{3,80}$' or p_delete is null then raise exception 'invalid_reference' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('gaming64:'||u::text,0));
 if p_delete then delete from fandixd_gaming64.notes where user_id=u and reference=p_reference;
 else
  if not exists(select 1 from fandixd_gaming64.games where name=p_game) then raise exception 'invalid_game' using errcode='22023';end if;
  if (select count(*) from fandixd_gaming64.notes where user_id=u)>=100 and not exists(select 1 from fandixd_gaming64.notes where user_id=u and reference=p_reference) then raise exception 'note_limit' using errcode='22023';end if;
  insert into fandixd_gaming64.notes(user_id,reference,game) values(u,p_reference,p_game) on conflict(user_id,reference) do update set game=excluded.game;
 end if;return true;
end $$;
create function fandixd_gaming64.admin_data() returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 perform fandixd_loyalty45.require_admin();
 return jsonb_build_object('games',(select jsonb_agg(to_jsonb(g) order by name) from fandixd_gaming64.games g),
 'catalog',coalesce((select jsonb_agg(to_jsonb(c) order by game,price,variant) from fandixd_gaming64.catalog() c),'[]'::jsonb),
 'campaigns',coalesce((select jsonb_agg(to_jsonb(c) - 'updated_by' order by ends_at desc,variant) from fandixd_gaming64.campaigns c),'[]'::jsonb));
end $$;
create function fandixd_gaming64.admin_feature(p_game text,p_featured boolean) returns boolean language plpgsql security definer set search_path='' as $$
begin perform fandixd_loyalty45.require_admin();
 if p_featured is null then raise exception 'invalid_feature' using errcode='22023';end if;
 update fandixd_gaming64.games set featured=p_featured where name=p_game;return found;
end $$;
create function fandixd_gaming64.admin_sale(p_variant text,p_price integer,p_start timestamptz,p_end timestamptz,p_enabled boolean,p_expected timestamptz) returns boolean language plpgsql security definer set search_path='' as $$
declare prior timestamptz;
begin
 perform fandixd_loyalty45.require_admin();
 if p_variant is null or p_variant !~ '^[0-9]{1,12}$' or p_enabled is null then raise exception 'invalid_sale' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('gaming64-sale:'||p_variant,0));
 select updated_at into prior from fandixd_gaming64.campaigns where variant=p_variant;
 if prior is distinct from p_expected then return false;end if;
 if not p_enabled then
  update fandixd_gaming64.campaigns set enabled=false,updated_at=clock_timestamp(),updated_by=auth.uid() where variant=p_variant;return found;
 end if;
 if p_price is null or p_price not between 1 and 1000000000 or p_start is null or p_end is null or p_end<=now() or p_start>now()+interval '30 days' or p_end<=p_start or p_end>p_start+interval '30 days' or not exists(select 1 from fandixd_gaming64.catalog() c where c.variant=p_variant) then raise exception 'invalid_sale' using errcode='22023';end if;
 if prior is null and (select count(*) from fandixd_gaming64.campaigns)>=500 then raise exception 'campaign_limit' using errcode='22023';end if;
 insert into fandixd_gaming64.campaigns(variant,price,starts_at,ends_at,enabled,updated_by) values(p_variant,p_price,p_start,p_end,true,auth.uid())
 on conflict(variant) do update set price=excluded.price,starts_at=excluded.starts_at,ends_at=excluded.ends_at,enabled=true,updated_at=clock_timestamp(),updated_by=auth.uid();
 return true;
end $$;
revoke all on all functions in schema fandixd_gaming64 from public,anon,authenticated;
grant execute on function fandixd_gaming64.public_data() to anon,authenticated;
grant execute on function fandixd_gaming64.member_data(integer),fandixd_gaming64.favorite(text,boolean),fandixd_gaming64.note(text,text,boolean),fandixd_gaming64.admin_data(),fandixd_gaming64.admin_feature(text,boolean),fandixd_gaming64.admin_sale(text,integer,timestamptz,timestamptz,boolean,timestamptz) to authenticated;
create function public.fandixd_gaming64_public() returns jsonb language sql stable security invoker set search_path='' as $$select fandixd_gaming64.public_data()$$;
create function public.fandixd_gaming64_member(p_offset integer) returns jsonb language sql stable security invoker set search_path='' as $$select fandixd_gaming64.member_data(p_offset)$$;
create function public.fandixd_gaming64_favorite(p_game text,p_value boolean) returns boolean language sql security invoker set search_path='' as $$select fandixd_gaming64.favorite(p_game,p_value)$$;
create function public.fandixd_gaming64_note(p_reference text,p_game text,p_delete boolean) returns boolean language sql security invoker set search_path='' as $$select fandixd_gaming64.note(p_reference,p_game,p_delete)$$;
create function public.fandixd_gaming64_admin_data() returns jsonb language sql stable security invoker set search_path='' as $$select fandixd_gaming64.admin_data()$$;
create function public.fandixd_gaming64_admin_feature(p_game text,p_featured boolean) returns boolean language sql security invoker set search_path='' as $$select fandixd_gaming64.admin_feature(p_game,p_featured)$$;
create function public.fandixd_gaming64_admin_sale(p_variant text,p_price integer,p_start timestamptz,p_end timestamptz,p_enabled boolean,p_expected timestamptz) returns boolean language sql security invoker set search_path='' as $$select fandixd_gaming64.admin_sale(p_variant,p_price,p_start,p_end,p_enabled,p_expected)$$;
revoke all on function public.fandixd_gaming64_public(),public.fandixd_gaming64_member(integer),public.fandixd_gaming64_favorite(text,boolean),public.fandixd_gaming64_note(text,text,boolean),public.fandixd_gaming64_admin_data(),public.fandixd_gaming64_admin_feature(text,boolean),public.fandixd_gaming64_admin_sale(text,integer,timestamptz,timestamptz,boolean,timestamptz) from public,anon,authenticated;
grant execute on function public.fandixd_gaming64_public() to anon,authenticated;
grant execute on function public.fandixd_gaming64_member(integer),public.fandixd_gaming64_favorite(text,boolean),public.fandixd_gaming64_note(text,text,boolean),public.fandixd_gaming64_admin_data(),public.fandixd_gaming64_admin_feature(text,boolean),public.fandixd_gaming64_admin_sale(text,integer,timestamptz,timestamptz,boolean,timestamptz) to authenticated;
notify pgrst,'reload schema';
