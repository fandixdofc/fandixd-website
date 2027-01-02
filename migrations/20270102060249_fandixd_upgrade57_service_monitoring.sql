-- Upgrade 57: read-only service monitoring; no order/payment or provider mutation.
create schema fandixd_monitor57;
revoke all on schema fandixd_monitor57 from public, anon, authenticated, service_role;
create table fandixd_monitor57.samples (
  sampled_at timestamptz not null,
  service text not null check (service in ('database','catalog','worker','website','catalog_api')),
  state text not null check (state in ('healthy','degraded','down','unknown','pending')),
  observed_at timestamptz,
  http_code integer,
  request_id bigint,
  primary key(sampled_at,service)
);
alter table fandixd_monitor57.samples enable row level security;
revoke all on fandixd_monitor57.samples from public,anon,authenticated,service_role;
create function fandixd_monitor57.collect() returns void language plpgsql set search_path='' as $$
begin
 update fandixd_monitor57.samples s
 set state=case when r.timed_out or r.error_msg is not null then 'down'
 when r.status_code between 200 and 299 then 'healthy'
 when r.status_code between 300 and 499 then 'degraded'
 when r.status_code>=500 then 'down' else 'unknown' end,
 http_code=r.status_code,observed_at=r.created,request_id=null
 from net._http_response r where s.state='pending' and s.request_id=r.id and r.created>=s.sampled_at;
 update fandixd_monitor57.samples set state='unknown',request_id=null
 where state='pending' and sampled_at<clock_timestamp()-interval '30 minutes';
end;$$;
create function fandixd_monitor57.capture() returns void language plpgsql set search_path='' as $$
declare t timestamptz:=clock_timestamp(); c record; w timestamptz; v record; rid bigint;
begin
 if not pg_try_advisory_xact_lock(570057) then return;end if;
 perform fandixd_monitor57.collect();
 if exists(select 1 from fandixd_monitor57.samples where sampled_at>t-interval '10 minutes') then return;end if;
 insert into fandixd_monitor57.samples(sampled_at,service,state,observed_at) values(t,'database','healthy',t);
 select synced_at,paused,last_error is not null as has_error,jsonb_typeof(snapshot->'games')='array' as valid into c from public.fandixd_omni_cache where id;
 insert into fandixd_monitor57.samples(sampled_at,service,state,observed_at)
 values(t,'catalog',case when c.paused or c.has_error then 'degraded'
 when c.synced_at is null then 'unknown'
 when c.synced_at>t+interval '5 minutes' or not coalesce(c.valid,false) then 'degraded'
 when c.synced_at<=t-interval '8 hours' then 'degraded' else 'healthy' end,c.synced_at);
 select heartbeat into w from public.fandixd_nick281_limits where id;
 insert into fandixd_monitor57.samples(sampled_at,service,state,observed_at)
 values(t,'worker',case when w is null then 'unknown' when w>t+interval '5 seconds' then 'unknown'
 when w<=t-interval '60 seconds' then 'down' else 'healthy' end,w);
 for v in select * from (values ('website','https://www.fandixd.kdns.fr/'),('catalog_api','https://oysijcregfbujvdulaid.supabase.co/functions/v1/fandixd-omni-sync')) as x(service,url)
 loop
  begin
   rid:=net.http_get(url:=v.url,timeout_milliseconds:=5000);
   insert into fandixd_monitor57.samples(sampled_at,service,state,request_id) values(t,v.service,'pending',rid);
  exception when others then
   insert into fandixd_monitor57.samples(sampled_at,service,state) values(t,v.service,'unknown');
  end;
 end loop;
 delete from fandixd_monitor57.samples where sampled_at<t-interval '30 days';
end;$$;
create function fandixd_monitor57.get(p_hours integer default 24) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare t timestamptz:=now(); latest timestamptz; result jsonb;
begin
 perform fandixd_staff56.require_scope('super');
 if p_hours is null or p_hours not in (24,168) then raise exception 'invalid_period' using errcode='22023';end if;
 select max(sampled_at) into latest from fandixd_monitor57.samples;
 select jsonb_build_object('as_of',t,'latest',latest,
 'stale',latest is null or latest<t-interval '35 minutes',
 'latest_services',coalesce((select jsonb_agg(jsonb_build_object('service',service,'state',state,'observed_at',observed_at,'http_code',http_code) order by service) from fandixd_monitor57.samples where sampled_at=latest),'[]'::jsonb),
 'summary',coalesce((select jsonb_agg(to_jsonb(x) order by service) from (select service,count(*) filter(where state='healthy') as healthy,count(*) filter(where state='degraded') as degraded,count(*) filter(where state='down') as down,count(*) filter(where state in ('unknown','pending')) as unknown from fandixd_monitor57.samples where sampled_at>=t-make_interval(hours=>p_hours) group by service)x),'[]'::jsonb),
 'history',coalesce((select jsonb_agg(to_jsonb(x) order by sampled_at desc,service) from (select sampled_at,service,state,http_code from fandixd_monitor57.samples where sampled_at>=t-make_interval(hours=>p_hours) and state in ('degraded','down','unknown') order by sampled_at desc,service limit 100)x),'[]'::jsonb)) into result;
 return result;
end;$$;
revoke all on all functions in schema fandixd_monitor57 from public,anon,authenticated,service_role;
grant usage on schema fandixd_monitor57 to authenticated;
grant execute on function fandixd_monitor57.get(integer) to authenticated;
create function public.fandixd_monitor57_get(p_hours integer default 24) returns jsonb language sql stable security invoker set search_path='' as $$ select fandixd_monitor57.get(p_hours); $$;
revoke all on function public.fandixd_monitor57_get(integer) from public,anon,authenticated,service_role;
grant execute on function public.fandixd_monitor57_get(integer) to authenticated;
select cron.schedule('fandixd-monitor57-15m','*/15 * * * *','select fandixd_monitor57.capture();');
select cron.schedule('fandixd-monitor57-collect','2,17,32,47 * * * *','select fandixd_monitor57.collect();');
