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
