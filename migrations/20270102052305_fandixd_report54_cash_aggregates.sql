-- Upgrade 54: read-only cash reports based on active Upgrade 53 entries.
create function fandixd_finance53.report54(p_from date,p_to date,p_group text) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare result jsonb;
begin
 perform fandixd_chat50.confirmed_user('admin');
 if p_from is null or p_to is null or p_from<'2000-01-01' or p_to>(now() at time zone 'Asia/Jakarta')::date or p_to<p_from or p_to-p_from>1830 or p_group is null or p_group not in ('day','week','month','year') or (p_group='day' and p_to-p_from>366) then raise exception 'invalid_period' using errcode='22023'; end if;
 with base as materialized (
  select entry_date,direction,category,amount_idr
  from fandixd_finance53.entries where entry_date between p_from and p_to and voided_at is null
 ), buckets as (
  select greatest(g::date,p_from) as period_start,least((g+case p_group when 'day' then interval '1 day' when 'week' then interval '1 week' when 'month' then interval '1 month' else interval '1 year' end)::date-1,p_to) as period_end,g::date as bucket
  from generate_series(date_trunc(p_group,p_from::timestamp),date_trunc(p_group,p_to::timestamp),case p_group when 'day' then interval '1 day' when 'week' then interval '1 week' when 'month' then interval '1 month' else interval '1 year' end) g
 ), sums as (
   select date_trunc(p_group,entry_date::timestamp)::date bucket,coalesce(sum(amount_idr) filter(where direction='income'),0) income,coalesce(sum(amount_idr) filter(where direction='expense'),0) expense,count(*) entries from base group by 1
 ), series as (
   select b.period_start,b.period_end,coalesce(s.income,0) income,coalesce(s.expense,0) expense,coalesce(s.income,0)-coalesce(s.expense,0) net,coalesce(s.entries,0) entries from buckets b left join sums s on s.bucket=b.bucket
 ), totals as (
   select coalesce(sum(amount_idr) filter(where direction='income'),0) income,coalesce(sum(amount_idr) filter(where direction='expense'),0) expense,count(*) entries from base
 ), category_totals as (
   select direction,category,sum(amount_idr) amount,count(*) entries from base group by direction,category
 )
 select jsonb_build_object('from',p_from,'to',p_to,'group',p_group,'totals',(select to_jsonb(totals)||jsonb_build_object('net',income-expense) from totals),'series',(select coalesce(jsonb_agg(to_jsonb(series) order by period_start),'[]'::jsonb) from series),'categories',(select coalesce(jsonb_agg(to_jsonb(category_totals) order by direction,amount desc,category),'[]'::jsonb) from category_totals)) into result;
 return result;
end;$$;
revoke all on function fandixd_finance53.report54(date,date,text) from public,anon,authenticated,service_role;
grant execute on function fandixd_finance53.report54(date,date,text) to authenticated;
create function public.fandixd_report54_get(p_from date,p_to date,p_group text) returns jsonb language sql stable security invoker set search_path='' as $$ select fandixd_finance53.report54(p_from,p_to,p_group) $$;
revoke all on function public.fandixd_report54_get(date,date,text) from public,anon,authenticated,service_role;
grant execute on function public.fandixd_report54_get(date,date,text) to authenticated;