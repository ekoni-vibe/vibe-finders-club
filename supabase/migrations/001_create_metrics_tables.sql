-- supabase/migrations/001_create_metrics_tables.sql
-- Metrics / aggregates tables for owner observability dashboard.
-- All tables are owned by the service role; access is gated by RLS below.

-- Pipeline deals: active deals per pipeline stage
create table if not exists public.pipeline_deals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  stage text not null default 'sourcing',
  address text,
  list_price numeric,
  arv numeric,
  rehab numeric,
  fee numeric,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Scrape events: volume tracking (last 7d)
create table if not exists public.scrape_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  zip text,
  records_scraped integer default 0,
  created_at timestamptz default now()
);

-- Resend sends: transactional email volume vs 100/day cap
create table if not exists public.resend_sends (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  domain text,
  sent_at timestamptz default now(),
  status text default 'sent'
);

-- AI usage aggregates: OpenRouter / Google AI Studio per-user cost
create table if not exists public.ai_usage_aggregates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  provider text not null check (provider in ('openrouter', 'google-ai-studio')),
  calls integer default 0,
  cost_cents integer default 0,
  date date default current_date,
  unique (user_id, provider, date)
);

-- Error events: rate tracking (last 24h)
create table if not exists public.error_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  error_type text,
  message text,
  created_at timestamptz default now()
);

-- Enable RLS on all metrics tables
alter table public.pipeline_deals enable row level security;
alter table public.scrape_events enable row level security;
alter table public.resend_sends enable row level security;
alter table public.ai_usage_aggregates enable row level security;
alter table public.error_events enable row level security;

-- Grant service role full access (used by admin functions)
grant all on public.pipeline_deals to service_role;
grant all on public.scrape_events to service_role;
grant all on public.resend_sends to service_role;
grant all on public.ai_usage_aggregates to service_role;
grant all on public.error_events to service_role;
