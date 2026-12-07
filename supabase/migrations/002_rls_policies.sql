-- supabase/migrations/002_rls_policies.sql
-- Row-level security policies on metrics tables.
-- Client-side role check is UX only; the real gate is RLS + the admin-bootstrap function.

---------------------------------------------------------------
-- pipeline_deals: users see only their own rows
---------------------------------------------------------------
create policy if not exists pipeline_deals_select_own
  on public.pipeline_deals for select
  using (auth.uid() = user_id);

create policy if not exists pipeline_deals_insert_own
  on public.pipeline_deals for insert
  with check (auth.uid() = user_id);

create policy if not exists pipeline_deals_update_own
  on public.pipeline_deals for update
  using (auth.uid() = user_id);

create policy if not exists pipeline_deals_delete_own
  on public.pipeline_deals for delete
  using (auth.uid() = user_id);

-- Admin (role='admin') can read all pipeline deals
create policy if not exists pipeline_deals_select_admin
  on public.pipeline_deals for select
  using (auth.jwt()->>'role' = 'admin');

---------------------------------------------------------------
-- scrape_events: users see only their own rows; admin reads all
---------------------------------------------------------------
create policy if not exists scrape_events_select_own
  on public.scrape_events for select
  using (auth.uid() = user_id);

create policy if not exists scrape_events_insert_own
  on public.scrape_events for insert
  with check (auth.uid() = user_id);

create policy if not exists scrape_events_select_admin
  on public.scrape_events for select
  using (auth.jwt()->>'role' = 'admin');

---------------------------------------------------------------
-- resend_sends: users see only their own rows; admin reads all
---------------------------------------------------------------
create policy if not exists resend_sends_select_own
  on public.resend_sends for select
  using (auth.uid() = user_id);

create policy if not exists resend_sends_insert_own
  on public.resend_sends for insert
  with check (auth.uid() = user_id);

create policy if not exists resend_sends_select_admin
  on public.resend_sends for select
  using (auth.jwt()->>'role' = 'admin');

---------------------------------------------------------------
-- ai_usage_aggregates: users see only their own rows; admin reads all
---------------------------------------------------------------
create policy if not exists ai_usage_aggregates_select_own
  on public.ai_usage_aggregates for select
  using (auth.uid() = user_id);

create policy if not exists ai_usage_aggregates_insert_own
  on public.ai_usage_aggregates for insert
  with check (auth.uid() = user_id);

create policy if not exists ai_usage_aggregates_select_admin
  on public.ai_usage_aggregates for select
  using (auth.jwt()->>'role' = 'admin');

---------------------------------------------------------------
-- error_events: users see only their own rows; admin reads all
---------------------------------------------------------------
create policy if not exists error_events_select_own
  on public.error_events for select
  using (auth.uid() = user_id);

create policy if not exists error_events_insert_own
  on public.error_events for insert
  with check (auth.uid() = user_id);

create policy if not exists error_events_select_admin
  on public.error_events for select
  using (auth.jwt()->>'role' = 'admin');

---------------------------------------------------------------
-- Views for admin aggregates (RLS inherited from underlying tables)
---------------------------------------------------------------

create or replace view public.v_admin_pipeline_stage_counts as
  select stage, count(*) as deal_count
  from public.pipeline_deals
  group by stage;

create or replace view public.v_admin_scrape_volume_7d as
  select date_trunc('day', created_at)::date as day, sum(records_scraped) as total_scraped
  from public.scrape_events
  where created_at >= now() - interval '7 days'
  group by day
  order by day;

create or replace view public.v_admin_resend_sends_today as
  select date_trunc('day', sent_at)::date as day, count(*) as sends_count
  from public.resend_sends
  where sent_at >= current_date
  group by day;

create or replace view public.v_admin_ai_usage_totals as
  select provider, sum(calls) as total_calls, sum(cost_cents) as total_cost_cents
  from public.ai_usage_aggregates
  group by provider;

create or replace view public.v_admin_error_rate_24h as
  select date_trunc('hour', created_at)::timestamp as hour, count(*) as error_count
  from public.error_events
  where created_at >= now() - interval '24 hours'
  group by hour
  order by hour;

-- Admin-only access to aggregate views
alter view public.v_admin_pipeline_stage_counts owner to service_role;
alter view public.v_admin_scrape_volume_7d owner to service_role;
alter view public.v_admin_resend_sends_today owner to service_role;
alter view public.v_admin_ai_usage_totals owner to service_role;
alter view public.v_admin_error_rate_24h owner to service_role;

create policy if not exists v_admin_pipeline_stage_counts_select_admin
  on public.v_admin_pipeline_stage_counts for select
  using (auth.jwt()->>'role' = 'admin');

create policy if not exists v_admin_scrape_volume_7d_select_admin
  on public.v_admin_scrape_volume_7d for select
  using (auth.jwt()->>'role' = 'admin');

create policy if not exists v_admin_resend_sends_today_select_admin
  on public.v_admin_resend_sends_today for select
  using (auth.jwt()->>'role' = 'admin');

create policy if not exists v_admin_ai_usage_totals_select_admin
  on public.v_admin_ai_usage_totals for select
  using (auth.jwt()->>'role' = 'admin');

create policy if not exists v_admin_error_rate_24h_select_admin
  on public.v_admin_error_rate_24h for select
  using (auth.jwt()->>'role' = 'admin');
