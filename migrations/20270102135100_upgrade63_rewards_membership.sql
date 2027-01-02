-- Upgrade 63: extend existing loyalty accounting, not a second wallet.
create schema fandixd_rewards63;
revoke all on schema fandixd_rewards63 from public, anon, authenticated;
grant usage on schema fandixd_rewards63 to authenticated;
create table fandixd_rewards63.settings(
 id boolean primary key default true check(id),
 platinum_min integer not null default 1500 check(platinum_min between 501 and 100000000),
 diamond_min integer not null default 5000 check(diamond_min between 502 and 100000000),
 bonus_points integer not null default 0 check(bonus_points between 0 and 10000),
 revision integer not null default 1 check(revision>0),
 updated_at timestamptz not null default now(),
 updated_by uuid references auth.users(id) on delete set null,
 check(diamond_min>platinum_min)
);
insert into fandixd_rewards63.settings(id) values(true);
create table fandixd_rewards63.referral_bonus(
 link_id uuid primary key references fandixd_referral46.links(id) on delete cascade,
 points integer not null check(points between 1 and 10000),
 created_at timestamptz not null default now()
);
create table fandixd_rewards63.published_vouchers(
 code text primary key references public.fandixd_vouchers44(code) on delete cascade,
 published_at timestamptz not null default now(),
 published_by uuid references auth.users(id) on delete set null
);
alter table fandixd_rewards63.settings enable row level security;
alter table fandixd_rewards63.referral_bonus enable row level security;
alter table fandixd_rewards63.published_vouchers enable row level security;
revoke all on all tables in schema fandixd_rewards63 from public,anon,authenticated;
-- Snapshot bonus on newly bound referral; never retroactively change existing links.
create function fandixd_rewards63.snapshot_bonus() returns trigger language plpgsql security definer set search_path='' as $$
declare n integer;
begin
 select bonus_points into n from fandixd_rewards63.settings where id;
 if n>0 then insert into fandixd_rewards63.referral_bonus(link_id,points) values(new.id,n) on conflict(link_id) do nothing; end if;
 return new;
end $$;
revoke all on function fandixd_rewards63.snapshot_bonus() from public,anon,authenticated;
create trigger rewards63_snapshot_bonus after insert on fandixd_referral46.links for each row execute function fandixd_rewards63.snapshot_bonus();

-- Retain old balances and compatibility tier; add five-level tier and transparent breakdown.
create or replace function fandixd_loyalty45.balance(p_user uuid) returns jsonb
language sql stable security definer set search_path='' as $$
 with e as (
  select coalesce(sum(amount_idr/1000),0)::bigint order_points,count(*)::bigint eligible_orders
  from public.fandixd_orders where customer_43_id=p_user and topup_sku is null and payment_status='paid' and order_status='completed' and amount_idr>0
 ), b as (
  select coalesce(sum(q.points) filter(where q.qualified),0)::bigint referral_points,count(*) filter(where q.qualified)::bigint qualified_links,
   count(*) filter(where not q.qualified)::bigint pending_links
  from (select s.points,exists(select 1 from fandixd_referral46.eligible(l.id)) qualified
        from fandixd_referral46.links l join fandixd_rewards63.referral_bonus s on s.link_id=l.id
        where l.referrer_id=p_user and l.invitee_id is not null) q
 ), r as (
  select coalesce(sum(points) filter(where state='pending'),0)::bigint pending,coalesce(sum(points) filter(where state='fulfilled'),0)::bigint used
  from fandixd_loyalty45.redemptions where user_id=p_user
 ), t as (select e.*,b.*,r.*,e.order_points+b.referral_points earned from e cross join b cross join r)
 select jsonb_build_object(
  'earned',earned,'pending',pending,'used',used,'available',greatest(0,earned-pending-used),'deficit',greatest(0,pending+used-earned),
  'eligible_orders',eligible_orders,'tier',case when earned>=500 then 'Gold' when earned>=100 then 'Silver' else 'Bronze' end,
  'tier63',case when earned>=s.diamond_min then 'Diamond' when earned>=s.platinum_min then 'Platinum' when earned>=500 then 'Gold' when earned>=100 then 'Silver' else 'Bronze' end,
  'order_points',order_points,'referral_points',referral_points,'qualified_links',qualified_links,'pending_links',pending_links,
  'bonus_points',s.bonus_points,'platinum_min',s.platinum_min,'diamond_min',s.diamond_min,
  'next_tier',case when earned>=s.diamond_min then null when earned>=s.platinum_min then 'Diamond' when earned>=500 then 'Platinum' when earned>=100 then 'Gold' else 'Silver' end,
  'next_at',case when earned>=s.diamond_min then null when earned>=s.platinum_min then s.diamond_min when earned>=500 then s.platinum_min when earned>=100 then 500 else 100 end)
 from t cross join fandixd_rewards63.settings s where s.id
$$;
-- Existing member and reward redemption RPCs now enforce the current verified session.
create or replace function fandixd_loyalty45.member_id() returns uuid language plpgsql stable security definer set search_path='' as $$
declare u uuid:=auth.uid();
begin
 if u is null or not fandixd_security59.valid_session() or not exists(select 1 from public.fandixd_customer41_profiles p where p.user_id=u) then
  raise exception 'member_required' using errcode='42501';
 end if;
 return u;
end $$;
-- Backwards-compatible extra member data; only administrator-published usable vouchers.
create or replace function fandixd_loyalty45.member_summary() returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=fandixd_loyalty45.member_id();
begin
 return fandixd_loyalty45.balance(u)||jsonb_build_object(
 'rewards',coalesce((select jsonb_agg(to_jsonb(t) order by t.points,t.id) from (select id,title,description,points from fandixd_loyalty45.rewards where active order by points,id limit 100)t),'[]'::jsonb),
 'requests',coalesce((select jsonb_agg(to_jsonb(t) order by t.created_at desc,t.id) from(select id,reward_title,points,state,created_at,decided_at from fandixd_loyalty45.redemptions where user_id=u order by created_at desc,id limit 50)t),'[]'::jsonb),
 'vouchers',coalesce((select jsonb_agg(to_jsonb(t) order by t.expires_at,t.code) from(select v.code,v.kind,v.value,v.min_amount,v.expires_at from public.fandixd_vouchers44 v join fandixd_rewards63.published_vouchers p on p.code=v.code where v.active and v.expires_at>now() and v.used_count<v.max_uses order by v.expires_at,v.code limit 100)t),'[]'::jsonb));
end $$;

create function fandixd_rewards63.admin_settings() returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 perform fandixd_loyalty45.require_admin();
 return (select jsonb_build_object('platinum_min',platinum_min,'diamond_min',diamond_min,'bonus_points',bonus_points,'revision',revision) from fandixd_rewards63.settings where id);
end $$;
create function fandixd_rewards63.admin_save(p_platinum integer,p_diamond integer,p_bonus integer,p_expected integer) returns boolean language plpgsql security definer set search_path='' as $$
begin
 perform fandixd_loyalty45.require_admin();
 if p_platinum is null or p_platinum not between 501 and 100000000 or p_diamond is null or p_diamond not between 502 and 100000000 or p_diamond<=p_platinum or p_bonus is null or p_bonus not between 0 and 10000 or p_expected is null or p_expected<1 then
  raise exception 'invalid_rewards63_config' using errcode='22023';
 end if;
 update fandixd_rewards63.settings set platinum_min=p_platinum,diamond_min=p_diamond,bonus_points=p_bonus,revision=revision+1,updated_at=clock_timestamp(),updated_by=auth.uid() where id and revision=p_expected;
 return found;
end $$;
create function fandixd_rewards63.admin_vouchers(p_offset integer) returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 perform fandixd_loyalty45.require_admin();
 if p_offset is null or p_offset not between 0 and 100000 then raise exception 'invalid_offset' using errcode='22023';end if;
 return coalesce((select jsonb_agg(to_jsonb(t) order by t.created_at desc,t.code) from(
 select v.code,v.kind,v.value,v.min_amount,v.max_uses,v.used_count,v.expires_at,v.active,v.created_at,(p.code is not null) published
 from public.fandixd_vouchers44 v left join fandixd_rewards63.published_vouchers p on p.code=v.code
 order by v.created_at desc,v.code limit 51 offset p_offset)t),'[]'::jsonb);
end $$;
create function fandixd_rewards63.admin_publish(p_code text,p_visible boolean) returns boolean language plpgsql security definer set search_path='' as $$
begin
 perform fandixd_loyalty45.require_admin();
 if p_code is null or p_code !~ '^[A-Z0-9][A-Z0-9_-]{2,31}$' or p_visible is null then raise exception 'invalid_voucher' using errcode='22023';end if;
 if p_visible then
  perform 1 from public.fandixd_vouchers44 where code=p_code and active and expires_at>now() and used_count<max_uses for share;
  if not found then raise exception 'voucher_unavailable' using errcode='22023';end if;
  insert into fandixd_rewards63.published_vouchers(code,published_by) values(p_code,auth.uid()) on conflict(code) do nothing;
 else delete from fandixd_rewards63.published_vouchers where code=p_code;
 end if;
 return true;
end $$;
revoke all on all functions in schema fandixd_rewards63 from public,anon,authenticated;
grant execute on function fandixd_rewards63.admin_settings(),fandixd_rewards63.admin_save(integer,integer,integer,integer),fandixd_rewards63.admin_vouchers(integer),fandixd_rewards63.admin_publish(text,boolean) to authenticated;
create function public.fandixd_rewards63_admin_settings() returns jsonb language sql stable security invoker set search_path='' as $$select fandixd_rewards63.admin_settings()$$;
create function public.fandixd_rewards63_admin_save(p_platinum integer,p_diamond integer,p_bonus integer,p_expected integer) returns boolean language sql security invoker set search_path='' as $$select fandixd_rewards63.admin_save(p_platinum,p_diamond,p_bonus,p_expected)$$;
create function public.fandixd_rewards63_admin_vouchers(p_offset integer) returns jsonb language sql stable security invoker set search_path='' as $$select fandixd_rewards63.admin_vouchers(p_offset)$$;
create function public.fandixd_rewards63_admin_publish(p_code text,p_visible boolean) returns boolean language sql security invoker set search_path='' as $$select fandixd_rewards63.admin_publish(p_code,p_visible)$$;
revoke all on function public.fandixd_rewards63_admin_settings(),public.fandixd_rewards63_admin_save(integer,integer,integer,integer),public.fandixd_rewards63_admin_vouchers(integer),public.fandixd_rewards63_admin_publish(text,boolean) from public,anon,authenticated;
grant execute on function public.fandixd_rewards63_admin_settings(),public.fandixd_rewards63_admin_save(integer,integer,integer,integer),public.fandixd_rewards63_admin_vouchers(integer),public.fandixd_rewards63_admin_publish(text,boolean) to authenticated;
notify pgrst,'reload schema';
