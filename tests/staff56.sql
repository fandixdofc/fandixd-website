begin;
select set_config('test56.admin',(select user_id::text from public.fandixd_admins join auth.users on id=user_id where email_confirmed_at is not null and not is_anonymous and deleted_at is null limit 1),true);
select set_config('test56.member',(select id::text from auth.users where email_confirmed_at is not null and not is_anonymous and deleted_at is null and not exists(select 1 from public.fandixd_admins where user_id=id) limit 1),true);
select set_config('test56.order',gen_random_uuid()::text,true);
insert into public.fandixd_orders(id,order_number,package_code,service_name,customer_name,customer_whatsapp,details,amount_idr,currency,order_status,payment_status,paid_at)
values(current_setting('test56.order')::uuid,'TEST56-'||upper(substr(replace(gen_random_uuid()::text,'-',''),1,20)),null,'TEST rollback','TEST rollback','620000000000','TEST rollback',25000,'IDR','confirmed','paid',now());
set local role authenticated;
do $$
declare a text:=current_setting('test56.admin'); m text:=current_setting('test56.member'); oid uuid:=current_setting('test56.order')::uuid; d jsonb; r jsonb; x text; rev int:=0; stamp timestamptz; fid uuid; pid uuid; tid uuid;
begin
 if nullif(a,'') is null or nullif(m,'') is null then raise exception 'missing_test_roles';end if;
 perform set_config('request.jwt.claims',jsonb_build_object('sub',m,'role','authenticated','is_anonymous',false)::text,true);
 if public.fandixd_staff56_role()->>'role'<>'none' then raise exception 'unexpected_existing_staff';end if;
 begin perform public.fandixd_staff56_list(0);raise exception 'member_admin_list_allowed';exception when insufficient_privilege then null;end;
 begin perform public.fandixd_staff56_assign(m::uuid,'TEST','finance',true,0);raise exception 'member_self_grant_allowed';exception when insufficient_privilege then null;end;
 d:=public.fandixd_chat50_send('member',null,gen_random_uuid(),'TEST rollback');tid:=(d->>'thread_id')::uuid;
 foreach x in array array['finance','product','transactions','support'] loop
  perform set_config('request.jwt.claims',jsonb_build_object('sub',a,'role','authenticated','is_anonymous',false)::text,true);
  if public.fandixd_staff56_role()->>'role'<>'super' then raise exception 'super_lost';end if;
  d:=public.fandixd_staff56_assign(m::uuid,'TEST rollback',x,true,rev);if d->>'saved'<>'true' then raise exception 'grant_failure';end if;rev:=(d->>'revision')::int;
  perform set_config('request.jwt.claims',jsonb_build_object('sub',m,'role','authenticated','is_anonymous',false)::text,true);
  if public.fandixd_staff56_role()->>'role'<>x or public.fandixd_admin_is_allowed() then raise exception 'role_gate_failure';end if;
  begin perform public.fandixd_admin_pro_list('','all',0);raise exception 'legacy_admin_allowed';exception when insufficient_privilege then null;end;
  begin perform public.fandixd_staff56_assign(m::uuid,'TEST','finance',true,rev);raise exception 'staff_self_grant_allowed';exception when insufficient_privilege then null;end;
  begin perform public.fandixd_finance53_list('2000-01-02','2000-01-03','all','all',0);if x<>'finance' then raise exception 'finance_cross_role';end if;exception when insufficient_privilege then if x='finance' then raise;end if;end;
  begin perform public.fandixd_report54_get('2000-01-02','2000-01-03','day');if x<>'finance' then raise exception 'reports_cross_role';end if;exception when insufficient_privilege then if x='finance' then raise;end if;end;
  begin perform public.fandixd_stock55_list('','all',0);if x<>'product' then raise exception 'stock_cross_role';end if;exception when insufficient_privilege then if x='product' then raise;end if;end;
  begin perform public.fandixd_chat50_inbox('admin','all',0);if x<>'support' then raise exception 'support_cross_role';end if;exception when insufficient_privilege then if x='support' then raise;end if;end;
  begin d:=public.fandixd_staff56_orders('TEST56- ',0);if x<>'transactions' then raise exception 'orders_cross_role';end if;exception when insufficient_privilege then if x='transactions' then raise;end if;end;
  if x='finance' then
   d:=public.fandixd_finance53_add(gen_random_uuid(),'2000-01-02','expense','hosting',1000,'cash','','TEST rollback');fid:=(d->>'id')::uuid;perform public.fandixd_finance53_void(fid,'TEST rollback');
  elsif x='product' then
   d:=public.fandixd_stock55_apply(gen_random_uuid(),'create',null,0,'TEST56-'||upper(substr(replace(gen_random_uuid()::text,'-',''),1,20)),'TEST rollback','license',2,true,0,'TEST rollback');pid:=(d->>'id')::uuid;perform public.fandixd_stock55_apply(gen_random_uuid(),'adjust',pid,1,null,null,null,null,null,3,'TEST rollback');
  elsif x='support' then
   d:=public.fandixd_chat50_send('admin',tid,gen_random_uuid(),'TEST rollback');if (d->>'thread_id')::uuid<>tid then raise exception 'support_send_failure';end if;
  end if;
  if x='transactions' then
   d:=public.fandixd_staff56_orders('TEST56-',0);select v into r from jsonb_array_elements(d->'rows') v where v->>'id'=oid::text;
   if r is null or r?'customer_name' or r?'customer_whatsapp' or r?'details' then raise exception 'redaction_failed';end if;
   stamp:=(r->>'updated_at')::timestamptz;d:=public.fandixd_staff56_advance_order(oid,stamp,'confirmed');if d->>'status'<>'in_progress' then raise exception 'advance_failed';end if;
   d:=public.fandixd_staff56_advance_order(oid,stamp,'confirmed');if d->>'saved'<>'false' then raise exception 'stale_advance_allowed';end if;
  end if;
 end loop;
 perform set_config('request.jwt.claims',jsonb_build_object('sub',a,'role','authenticated','is_anonymous',false)::text,true);
 d:=public.fandixd_staff56_assign(m::uuid,'TEST rollback','support',false,rev);if d->>'saved'<>'true' then raise exception 'revoke_failure';end if;
 if (public.fandixd_staff56_list(0)->'audit') is null then raise exception 'audit_failure';end if;
 perform set_config('request.jwt.claims',jsonb_build_object('sub',m,'role','authenticated','is_anonymous',false)::text,true);
 if public.fandixd_staff56_role()->>'role'<>'none' then raise exception 'revocation_not_effective';end if;
 begin perform public.fandixd_chat50_inbox('admin','all',0);raise exception 'revoked_staff_allowed';exception when insufficient_privilege then null;end;
 perform public.fandixd_chat50_inbox('member','all',0);
end$$;
reset role;
rollback;
select 'PASS: super preserved, self-grant denied, four isolated roles, legacy admin denied, scope writes, order redaction and advancement, stale-write rejection, revoke effective, customer chat; rolled back' result;