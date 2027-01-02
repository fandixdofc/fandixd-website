-- Upgrade 56: status optimistic concurrency in addition to timestamp.
create function fandixd_staff56.advance_order(p_id uuid,p_expected timestamptz,p_expected_status text) returns jsonb
language plpgsql volatile security definer set search_path='' as $$
declare a uuid:=fandixd_staff56.require_scope('transactions'); o public.fandixd_orders%rowtype; nxt text;
begin
 if p_id is null or p_expected is null or p_expected_status is null then raise exception 'invalid_order' using errcode='22023';end if;
 select * into o from public.fandixd_orders where id=p_id and topup_sku is null for update;
 if not found or o.updated_at is distinct from p_expected or o.order_status is distinct from p_expected_status then return jsonb_build_object('saved',false);end if;
 if o.payment_status<>'paid' or o.order_status not in ('confirmed','in_progress','review') then raise exception 'not_eligible' using errcode='22023';end if;
 nxt:=case o.order_status when 'confirmed' then 'in_progress' when 'in_progress' then 'review' else 'completed' end;
 update public.fandixd_orders set order_status=nxt where id=p_id;
 insert into public.fandixd_admin_audit(admin_id,order_id,old_status,new_status) values(a,p_id,o.order_status,nxt);
 return jsonb_build_object('saved',true,'status',nxt);
end;$$;

revoke all on function public.fandixd_staff56_advance(uuid,timestamptz),fandixd_staff56.advance(uuid,timestamptz) from public,anon,authenticated,service_role;
revoke all on function fandixd_staff56.advance_order(uuid,timestamptz,text) from public,anon,authenticated,service_role;
grant execute on function fandixd_staff56.advance_order(uuid,timestamptz,text) to authenticated;
create function public.fandixd_staff56_advance_order(p_id uuid,p_expected timestamptz,p_expected_status text) returns jsonb language sql volatile security invoker set search_path='' as $$select fandixd_staff56.advance_order(p_id,p_expected,p_expected_status)$$;
revoke all on function public.fandixd_staff56_advance_order(uuid,timestamptz,text) from public,anon,authenticated,service_role;
grant execute on function public.fandixd_staff56_advance_order(uuid,timestamptz,text) to authenticated;