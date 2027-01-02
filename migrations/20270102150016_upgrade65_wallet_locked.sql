-- Upgrade 65: locked wallet foundation. No public deposit, credit, spending, or payment endpoint.
-- The private posting primitive has NO grant to browser roles or service_role.
create schema fandixd_wallet65;
revoke all on schema fandixd_wallet65 from public,anon,authenticated,service_role;
grant usage on schema fandixd_wallet65 to authenticated;
create table fandixd_wallet65.accounts(
 user_id uuid primary key references auth.users(id) on delete restrict,
 balance_idr bigint not null default 0 check(balance_idr between 0 and 1000000000000),
 updated_at timestamptz not null default clock_timestamp()
);
create table fandixd_wallet65.ledger(
 id uuid primary key default gen_random_uuid(),
 seq bigint generated always as identity unique,
 user_id uuid not null references fandixd_wallet65.accounts(user_id) on delete restrict,
 kind text not null check(kind in ('deposit','payment')),
 amount_idr bigint not null check(amount_idr between 1 and 1000000000000),
 balance_after bigint not null check(balance_after between 0 and 1000000000000),
 source_ref text not null check(source_ref ~ '^[A-Za-z0-9._:-]{3,120}$'),
 created_at timestamptz not null default clock_timestamp(),
 unique(kind,source_ref)
);
create index wallet65_ledger_user_seq on fandixd_wallet65.ledger(user_id,seq desc);
alter table fandixd_wallet65.accounts enable row level security;
alter table fandixd_wallet65.ledger enable row level security;
revoke all on all tables in schema fandixd_wallet65 from public,anon,authenticated,service_role;
revoke all on all sequences in schema fandixd_wallet65 from public,anon,authenticated,service_role;
-- Private primitive for controlled SQL fixtures only until a vetted provider/debit adapter is built.
-- Idempotency key must be assigned and independently verified by the future server adapter.
create function fandixd_wallet65.post_entry(p_user uuid,p_kind text,p_amount bigint,p_ref text) returns jsonb
language plpgsql volatile security invoker set search_path='' as $$
declare old fandixd_wallet65.ledger%rowtype; current_balance bigint; new_balance bigint; entry_id uuid;
begin
 if p_user is null or p_kind is null or p_kind not in ('deposit','payment') or p_amount is null or p_amount not between 1 and 1000000000000 or p_ref is null or p_ref !~ '^[A-Za-z0-9._:-]{3,120}$' then raise exception 'invalid_wallet_entry' using errcode='22023';end if;
 -- Serialize the idempotency reference across users, then the user's balance.
 perform pg_advisory_xact_lock(hashtextextended('wallet65:'||p_kind||':'||p_ref,0));
 select * into old from fandixd_wallet65.ledger where kind=p_kind and source_ref=p_ref;
 if found then
  if old.user_id<>p_user or old.amount_idr<>p_amount then raise exception 'wallet_reference_conflict' using errcode='22023';end if;
  return jsonb_build_object('id',old.id,'balance_after',old.balance_after,'duplicate',true);
 end if;
 insert into fandixd_wallet65.accounts(user_id) values(p_user) on conflict do nothing;
 select balance_idr into current_balance from fandixd_wallet65.accounts where user_id=p_user for update;
 new_balance:=current_balance+case when p_kind='deposit' then p_amount else -p_amount end;
 if new_balance<0 then raise exception 'insufficient_wallet_balance' using errcode='22023';end if;
 if new_balance>1000000000000 then raise exception 'wallet_balance_limit' using errcode='22023';end if;
 insert into fandixd_wallet65.ledger(user_id,kind,amount_idr,balance_after,source_ref) values(p_user,p_kind,p_amount,new_balance,p_ref) returning id into entry_id;
 update fandixd_wallet65.accounts set balance_idr=new_balance,updated_at=clock_timestamp() where user_id=p_user;
 return jsonb_build_object('id',entry_id,'balance_after',new_balance,'duplicate',false);
end $$;
-- Customer: only their own data; session, role and profile verified at request time.
create function fandixd_wallet65.member(p_offset integer) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare u uuid;
begin
 u:=fandixd_chat50.confirmed_user('member');
 if u<>fandixd_loyalty45.member_id() then raise exception 'forbidden' using errcode='42501';end if;
 if p_offset is null or p_offset not between 0 and 100000 then raise exception 'invalid_offset' using errcode='22023';end if;
 return jsonb_build_object('mode','locked','currency','IDR','deposit_enabled',false,'payment_enabled',false,
 'balance_idr',coalesce((select balance_idr from fandixd_wallet65.accounts where user_id=u),0),
 'entries',coalesce((select jsonb_agg(to_jsonb(t) order by t.seq desc) from (select id,seq,kind,amount_idr,balance_after,created_at from fandixd_wallet65.ledger where user_id=u order by seq desc limit 21 offset p_offset)t),'[]'::jsonb));
end $$;
create function fandixd_wallet65.admin(p_offset integer) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
 perform fandixd_chat50.confirmed_user('admin');
 perform fandixd_loyalty45.require_admin();
 if not fandixd_security59.valid_session() then raise exception 'forbidden' using errcode='42501';end if;
 if p_offset is null or p_offset not between 0 and 100000 then raise exception 'invalid_offset' using errcode='22023';end if;
 return jsonb_build_object('mode','locked','deposit_enabled',false,'payment_enabled',false,
 'accounts',(select count(*) from fandixd_wallet65.accounts),
 'balance_idr',(select coalesce(sum(balance_idr),0) from fandixd_wallet65.accounts),
 'entries_count',(select count(*) from fandixd_wallet65.ledger),
 'reconciliation_mismatches',(select count(*) from fandixd_wallet65.accounts a left join (select user_id,sum(case when kind='deposit' then amount_idr else -amount_idr end) net from fandixd_wallet65.ledger group by user_id) l on a.user_id=l.user_id where a.balance_idr<>coalesce(l.net,0)),
 'entries',coalesce((select jsonb_agg(to_jsonb(t) order by t.seq desc) from (select id,seq,user_id,kind,amount_idr,balance_after,source_ref,created_at from fandixd_wallet65.ledger order by seq desc limit 21 offset p_offset)t),'[]'::jsonb));
end $$;
revoke all on all functions in schema fandixd_wallet65 from public,anon,authenticated,service_role;
grant execute on function fandixd_wallet65.member(integer),fandixd_wallet65.admin(integer) to authenticated;
create function public.fandixd_wallet65_member(p_offset integer) returns jsonb language sql stable security invoker set search_path='' as $$select fandixd_wallet65.member(p_offset)$$;
create function public.fandixd_wallet65_admin(p_offset integer) returns jsonb language sql stable security invoker set search_path='' as $$select fandixd_wallet65.admin(p_offset)$$;
revoke all on function public.fandixd_wallet65_member(integer),public.fandixd_wallet65_admin(integer) from public,anon,authenticated,service_role;
grant execute on function public.fandixd_wallet65_member(integer),public.fandixd_wallet65_admin(integer) to authenticated;
notify pgrst,'reload schema';
