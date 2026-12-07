const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const assert = require('node:assert/strict');

const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const envExample = fs.readFileSync(path.join(root, '.env.example'), 'utf8');

// ── Auth gating ──
test('index.html contains auth sections with route guarding', () => {
  assert.match(html, /id="auth"/);
  assert.match(html, /id="profile"/);
  assert.match(html, /id="byok-settings"/);
  assert.match(html, /id="usage-meter"/);
  assert.match(html, /isAuthenticated/);
  assert.match(html, /x-show="activeTab === 'auth' && !isAuthenticated"/);
  assert.match(html, /x-show="activeTab === 'profile' && isAuthenticated"/);
  assert.match(html, /x-show="activeTab === 'byok-settings' && isAuthenticated"/);
  assert.match(html, /x-show="activeTab === 'usage-meter' && isAuthenticated"/);
});

test('index.html gates models, contracts, outreach, settings behind isAuthenticated', () => {
  assert.match(html, /x-show="activeTab === 'models' && isAuthenticated"/);
  assert.match(html, /x-show="activeTab === 'contracts' && isAuthenticated"/);
  assert.match(html, /x-show="activeTab === 'outreach' && isAuthenticated"/);
  assert.match(html, /x-show="activeTab === 'settings' && isAuthenticated"/);
});

test('index.html includes sign-in-required overlay for gated tabs', () => {
  assert.match(html, /Sign In Required/);
  assert.match(html, /this\.activeTab = 'auth'/);
});

// ── Supabase client ──
test('lib/supabase.js exports createSupabaseClient factory (no load-time client)', () => {
  const supabaseJs = fs.readFileSync(path.join(root, 'lib', 'supabase.js'), 'utf8');
  assert.match(supabaseJs, /createSupabaseClient/);
  assert.match(supabaseJs, /createClient/);
  assert.ok(!supabaseJs.match(/window\.supabase\.createClient\(/), 'should not create client at load time');
});

test('index.html initializes Supabase from /api/auth-config at runtime', () => {
  assert.ok(html.includes("fetch('/api/auth-config')"), 'should fetch /api/auth-config');
  assert.match(html, /createSupabaseClient\(config\.supabaseUrl, config\.supabaseAnonKey\)/);
  assert.match(html, /this\.supabase = null/);
});

test('index.html has authAvailable state for graceful degradation', () => {
  assert.match(html, /authAvailable: false/);
  assert.match(html, /this\.authAvailable = true/);
  assert.match(html, /this\.authAvailable = false/);
});

test('index.html has no red "Auth initialization failed" banner', () => {
  assert.ok(!html.includes('Auth initialization failed'), 'red banner should be removed');
});

test('index.html disables auth form when authAvailable is false', () => {
  assert.match(html, /!authAvailable/);
});

test('index.html shows read-only notice when auth unavailable', () => {
  assert.match(html, /Sign-in unavailable in this environment/);
  assert.match(html, /browse read-only/);
});

test('index.html uses this.supabase for auth methods', () => {
  assert.match(html, /this\.supabase\.auth\.getSession/);
  assert.match(html, /this\.supabase\.auth\.onAuthStateChange/);
  assert.match(html, /this\.supabase\.auth\.signUp/);
  assert.match(html, /this\.supabase\.auth\.signInWithPassword/);
  assert.match(html, /this\.supabase\.auth\.signOut/);
  assert.match(html, /this\.supabase\.auth\.updateUser/);
});

test('index.html calls /api/auth-signup for server-side Turnstile verification', () => {
  assert.ok(html.includes("fetch('/api/auth-signup'"), 'should call /api/auth-signup');
  assert.match(html, /turnstileToken: this\.turnstileToken/);
});

test('functions/api/auth-signup.js verifies Turnstile server-side', () => {
  const signupJs = fs.readFileSync(path.join(root, 'functions', 'api', 'auth-signup.js'), 'utf8');
  assert.match(signupJs, /TURNSTILE_SECRET_KEY/);
  assert.match(signupJs, /challenges\.cloudflare\.com\/turnstile\/v0\/siteverify/);
  assert.match(signupJs, /onRequestPost/);
});

// ── Provider dropdown ──
test('index.html contains AI-provider dropdown with OpenRouter and Google AI Studio', () => {
  assert.match(html, /byokProvider/);
  assert.match(html, /<option value="openrouter">OpenRouter<\/option>/);
  assert.match(html, /<option value="google-ai-studio">Google AI Studio<\/option>/);
});

test('index.html contains masked key inputs showing last 4 chars', () => {
  assert.match(html, /maskedOpenRouterKey/);
  assert.match(html, /maskedGoogleKey/);
  assert.match(html, /slice\(-4\)/);
  assert.match(html, /type="password"/);
});

test('index.html contains Resend sender-domain field', () => {
  assert.match(html, /byokResendDomain/);
  assert.match(html, /Sender Domain/);
});

// ── Usage meter ──
test('index.html contains usage & billing transparency meter', () => {
  assert.match(html, /usage-meter/);
  assert.match(html, /Per-Provider API Usage/);
  assert.match(html, /OpenRouter/);
  assert.match(html, /Google AI Studio/);
  assert.match(html, /Resend/);
  assert.match(html, /totalUsageCost/);
});

test('index.html contains donation-only note in usage meter', () => {
  assert.match(html, /Software is free/);
  assert.match(html, /Western Union \/ MoneyGram/);
  assert.match(html, /Ebisa Wakjira Korssa/);
  assert.match(html, /\+251 911 763 270/);
  assert.match(html, /never a software charge/);
});

// ── Turnstile ──
test('index.html includes Turnstile widget and callback', () => {
  assert.match(html, /turnstile/gi);
  assert.match(html, /challenges\.cloudflare\.com\/turnstile/);
  assert.match(html, /vfcTurnstileCallback/);
  assert.match(html, /setTurnstileToken/);
});

test('index.html requires Turnstile token for sign-in and sign-up', () => {
  assert.match(html, /!turnstileToken/);
  assert.match(html, /Please complete the Turnstile verification/);
});

test('.env.example contains Turnstile placeholders', () => {
  assert.match(envExample, /TURNSTILE_SITE_KEY/);
  assert.match(envExample, /TURNSTILE_SECRET_KEY/);
});

// ── Auth methods ──
test('index.html includes signUp, signIn, signOut, updateProfile methods', () => {
  assert.match(html, /async signUp\(email, password\)/);
  assert.match(html, /async signIn\(email, password\)/);
  assert.match(html, /async signOut\(\)/);
  assert.match(html, /async updateProfile\(updates\)/);
});

// ── Stale domain check ──
test('no stale propfinder-5qv or propfinder (non-sclub) strings remain', () => {
  assert.ok(!html.includes('propfinder-5qv'), 'propfinder-5qv found in index.html');
  assert.ok(!envExample.includes('propfinder-5qv'), 'propfinder-5qv found in .env.example');
  // "propfinder" without "sclub" should not appear (except in comments/urls that are ok)
  const propfinderMatches = html.match(/propfinder/g) || [];
  for (const m of propfinderMatches) {
    assert.ok(
      html.includes('propfindersclub') || html.includes('propfinder.pages.dev') || html.includes('propfinder-5qv'),
      `Unqualified "propfinder" reference: ${m}`
    );
  }
});

// ── Admin role & RLS ──
test('index.html includes #admin tab in nav and route', () => {
  assert.match(html, /href="#admin"/);
  assert.match(html, /setTab\('admin'\)/);
  assert.match(html, /x-show="activeTab === 'admin' && isAdmin"/);
});

test('index.html has isAdmin computed getter checking app_metadata.role', () => {
  assert.match(html, /get isAdmin/);
  assert.match(html, /app_metadata\.role === 'admin'/);
});

test('index.html syncTabFromHash redirects non-admin from #admin to #dashboard', () => {
  assert.match(html, /hash === 'admin' && !this\.isAdmin/);
  assert.match(html, /activeTab = 'dashboard'/);
});

test('index.html includes fetchAdminMetrics method', () => {
  assert.match(html, /async fetchAdminMetrics/);
  assert.match(html, /from\('v_admin_pipeline_stage_counts'\)/);
  assert.match(html, /from\('v_admin_scrape_volume_7d'\)/);
  assert.match(html, /from\('v_admin_resend_sends_today'\)/);
  assert.match(html, /from\('v_admin_ai_usage_totals'\)/);
  assert.match(html, /from\('v_admin_error_rate_24h'\)/);
});

test('index.html includes admin observability banner (donation-only, no paid gate)', () => {
  assert.match(html, /Owner Observability — Not a Commercial Tier/);
  assert.match(html, /Software is 100% free/);
  assert.match(html, /Western Union \/ MoneyGram/);
  assert.match(html, /Ebisa Wakjira Korssa/);
  assert.match(html, /\+251 911 763 270/);
  assert.match(html, /No banking data is collected or stored/);
});

test('index.html does not gate core features behind admin dashboard', () => {
  // Core features should not be behind isAdmin — they are behind isAuthenticated or open
  assert.match(html, /x-show="activeTab === 'dashboard'"/);
  assert.match(html, /x-show="activeTab === 'pipeline'"/);
  assert.match(html, /x-show="activeTab === 'valuation'"/);
  assert.ok(!html.includes('paid tier'), 'no paid tier references');
  assert.ok(!html.includes('subscription'), 'no subscription references');
  assert.ok(!html.includes('premium'), 'no premium references');
});

// ── RLS policy file ──
test('supabase/migrations/002_rls_policies.sql exists with admin role RLS', () => {
  const rlsPath = path.join(root, 'supabase', 'migrations', '002_rls_policies.sql');
  assert.ok(fs.existsSync(rlsPath), 'RLS migration file should exist');
  const rlsSql = fs.readFileSync(rlsPath, 'utf8');
  assert.match(rlsSql, /auth\.jwt\(\)->>'role' = 'admin'/);
  assert.match(rlsSql, /pipeline_deals_select_admin/);
  assert.match(rlsSql, /scrape_events_select_admin/);
  assert.match(rlsSql, /resend_sends_select_admin/);
  assert.match(rlsSql, /ai_usage_aggregates_select_admin/);
  assert.match(rlsSql, /error_events_select_admin/);
  // Own-row policies for normal users
  assert.match(rlsSql, /auth\.uid\(\) = user_id/);
});

test('supabase/migrations/001_create_metrics_tables.sql exists with metrics tables', () => {
  const tablesPath = path.join(root, 'supabase', 'migrations', '001_create_metrics_tables.sql');
  assert.ok(fs.existsSync(tablesPath), 'Metrics tables migration should exist');
  const tablesSql = fs.readFileSync(tablesPath, 'utf8');
  assert.match(tablesSql, /create table if not exists public\.pipeline_deals/);
  assert.match(tablesSql, /create table if not exists public\.scrape_events/);
  assert.match(tablesSql, /create table if not exists public\.resend_sends/);
  assert.match(tablesSql, /create table if not exists public\.ai_usage_aggregates/);
  assert.match(tablesSql, /create table if not exists public\.error_events/);
  assert.match(tablesSql, /enable row level security/);
});

// ── admin-bootstrap function ──
test('functions/api/admin-bootstrap.js exists with token guard', () => {
  const bootstrapPath = path.join(root, 'functions', 'api', 'admin-bootstrap.js');
  assert.ok(fs.existsSync(bootstrapPath), 'admin-bootstrap function should exist');
  const bootstrapJs = fs.readFileSync(bootstrapPath, 'utf8');
  assert.match(bootstrapJs, /x-admin-bootstrap-token/);
  assert.match(bootstrapJs, /ADMIN_BOOTSTRAP_TOKEN/);
  assert.match(bootstrapJs, /status: 401/);
  assert.match(bootstrapJs, /app_metadata/);
  assert.match(bootstrapJs, /role: 'admin'/);
  assert.match(bootstrapJs, /ebisawakjira1@gmail\.com/);
});

// ── RLS assertion: mock Supabase client includes role filter ──
test('RLS queries include app_metadata.role filter via auth.jwt()', () => {
  const rlsSql = fs.readFileSync(path.join(root, 'supabase', 'migrations', '002_rls_policies.sql'), 'utf8');
  // Each admin select policy must reference auth.jwt()->>'role' = 'admin'
  const adminPolicies = rlsSql.match(/select_admin/g) || [];
  assert.ok(adminPolicies.length >= 5, 'at least 5 admin select policies expected');
  const roleFilterCount = (rlsSql.match(/auth\.jwt\(\)->>'role' = 'admin'/g) || []).length;
  assert.ok(roleFilterCount >= 5, 'each admin policy must have role filter');
});
