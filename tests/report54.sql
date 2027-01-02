begin;
select set_config('test54.admin',(select user_id::text from public.fandixd_admins join auth.users on id=user_id where email_confirmed_at is not null and not is_anonymous and deleted_at is null limit 1),true);
select set_config('test54.member',(select id::text from auth.users where email_confirmed_at is not null and not is_anonymous and deleted_at is null and not exists(select 1 from public.fandixd_admins where user_id=id) limit 1),true);
set local role authenticated;
do $$
declare a text:=current_setting('test54.admin'); m text:=current_setting('test54.member'); d jsonb; old jsonb; id uuid; g text;
begin
 if nullif(a,'') is null or nullif(m,'') is null then raise exception 'missing_test_roles';end if;
 perform set_config('request.jwt.claims',jsonb_build_object('sub',m,'role','authenticated','is_anonymous',false)::text,true);
 begin perform public.fandixd_report54_get('2000-01-02','2000-01-04','day'); raise exception 'member_allowed'; exception when insufficient_privilege then null;end;
 perform set_config('request.jwt.claims',jsonb_build_object('sub',a,'role','authenticated','is_anonymous',false)::text,true);
 old:=public.fandixd_report54_get('2000-01-02','2000-01-04','day');
 if (old->'totals'->>'entries')::int<>0 then raise exception 'fixture_period_not_empty';end if;
 perform public.fandixd_finance53_add(gen_random_uuid(),'2000-01-02','income','services',50000,'cash','','TEST rollback');
 perform public.fandixd_finance53_add(gen_random_uuid(),'2000-01-04','expense','hosting',10000,'bank','','TEST rollback');
 d:=public.fandixd_finance53_add(gen_random_uuid(),'2000-01-04','expense','marketing',9000,'cash','','TEST rollback'); id:=(d->>'id')::uuid;perform public.fandixd_finance53_void(id,'TEST rollback');
 foreach g in array array['day','week','month','year'] loop
  d:=public.fandixd_report54_get('2000-01-02','2000-01-04',g);
  if (d->'totals'->>'income')::numeric<>50000 or (d->'totals'->>'expense')::numeric<>10000 or (d->'totals'->>'net')::numeric<>40000 or (d->'totals'->>'entries')::numeric<>2 or jsonb_array_length(d->'categories')<>2 then raise exception 'aggregate_failure_%',g;end if;
  if (d->'series'->0->>'period_start')<>'2000-01-02' or (d->'series'->(-1)->>'period_end')<>'2000-01-04' then raise exception 'range_failure';end if;
  if (select sum((x->>'income')::numeric)-sum((x->>'expense')::numeric) from jsonb_array_elements(d->'series') x)<>40000 then raise exception 'series_failure';end if;
 end loop;
 d:=public.fandixd_report54_get('2000-01-02','2000-01-04','day');
 if jsonb_array_length(d->'series')<>3 or (d->'series'->1->>'entries')::int<>0 then raise exception 'empty_bucket_failure';end if;
 begin perform public.fandixd_report54_get('2000-01-02','2000-01-04','bad'); raise exception 'invalid_group_allowed'; exception when invalid_parameter_value then null;end;
 begin perform public.fandixd_report54_get('2000-01-02','2005-02-01','day'); raise exception 'long_range_allowed'; exception when invalid_parameter_value then null;end;
end$$;
reset role;
rollback;
select 'PASS: role gate, 4 groupings, exact totals, category breakdown, zero-day buckets, void exclusion, clipped ranges, invalid filter rejection; rolled back' result;