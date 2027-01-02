begin;
select set_config('test53.admin',(select user_id::text from public.fandixd_admins join auth.users on id=user_id where email_confirmed_at is not null and not is_anonymous and deleted_at is null limit 1),true);
select set_config('test53.member',(select id::text from auth.users where email_confirmed_at is not null and not is_anonymous and deleted_at is null and not exists(select 1 from public.fandixd_admins where user_id=id) limit 1),true);
set local role authenticated;
do $$
declare a text:=current_setting('test53.admin'); m text:=current_setting('test53.member'); n uuid:=gen_random_uuid(); k uuid:=gen_random_uuid(); d jsonb; i uuid; r jsonb;
begin
 if nullif(a,'') is null or nullif(m,'') is null then raise exception 'missing_test_roles';end if;
 perform set_config('request.jwt.claims',jsonb_build_object('sub',m,'role','authenticated','is_anonymous',false)::text,true);
 begin perform public.fandixd_finance53_list('2000-01-02','2000-01-02','all','all',0); raise exception 'member_list_allowed'; exception when insufficient_privilege then null;end;
 begin perform public.fandixd_finance53_add(n,'2000-01-02','income','services',25000,'cash','','TEST rollback'); raise exception 'member_add_allowed'; exception when insufficient_privilege then null;end;
 begin perform public.fandixd_finance53_void(n,'TEST'); raise exception 'member_void_allowed'; exception when insufficient_privilege then null;end;
 perform set_config('request.jwt.claims',jsonb_build_object('sub',a,'role','authenticated','is_anonymous',false)::text,true);
 d:=public.fandixd_finance53_add(n,'2000-01-02','income','services',25000,'cash','','TEST rollback'); i:=(d->>'id')::uuid;
 r:=public.fandixd_finance53_add(n,'2000-01-02','income','services',25000,'cash','','TEST rollback'); if not (r->>'duplicate')::boolean or r->>'id'<>i::text then raise exception 'duplicate_failure';end if;
 begin perform public.fandixd_finance53_add(n,'2000-01-02','income','services',25001,'cash','','TEST rollback'); raise exception 'nonce_conflict_allowed'; exception when invalid_parameter_value then null;end;
 begin perform public.fandixd_finance53_add(gen_random_uuid(),'2000-01-02','income','services',-1,'cash','','TEST rollback'); raise exception 'negative_allowed'; exception when invalid_parameter_value then null;end;
 perform public.fandixd_finance53_add(k,'2000-01-02','expense','hosting',10000,'bank','','TEST rollback');
 d:=public.fandixd_finance53_list('2000-01-02','2000-01-02','all','all',0);
 if (d->'totals'->>'income')::numeric<>25000 or (d->'totals'->>'expense')::numeric<>10000 or (d->'totals'->>'net')::numeric<>15000 or (d->>'count')::integer<>2 then raise exception 'totals_failure';end if;
 perform public.fandixd_finance53_void(i,'TEST pembatalan');
 d:=public.fandixd_finance53_list('2000-01-02','2000-01-02','all','all',0);
 if (d->'totals'->>'net')::numeric<>-10000 or (d->'totals'->>'voided')::integer<>1 then raise exception 'void_failure';end if;
end$$;
reset role;
rollback;
select 'PASS: member denied, admin list/add/void, duplicate nonce, conflicting nonce, negative amount, cash calculation, reversal; rollback' result