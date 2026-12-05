# Changelog

## v1.1.0 — Account harmonization, hash-routed tabs, BYOK auth layer, donation-only

- Migrated Cloudflare Pages project to `propfindersclub` under `ebisawakjira1` via API token
- Replaced vertical sidebar with sticky horizontal hash-routed tabs (Dashboard, Pipeline, Valuation, Models, Contracts, Outreach, Settings, Auth, Profile, BYOK Settings, Usage Meter, Local Setup)
- Added Supabase Auth layer (email/password signup/login, route guarding, profile metadata)
- Added BYOK Settings with AI-provider dropdown (OpenRouter, Google AI Studio), masked key inputs, Resend sender domain
- Added Usage & Billing transparency meter (per-provider API call counts + estimated cost, donation-only note)
- Added Cloudflare Turnstile protection on signup/login
- Purged stale `propfinder-5qv` / `propfinder` (non-sclub) domain strings
- Removed legacy `webhook/airtable` (superseded by Cloudflare Pages Function)
- Removed deprecated `MAKE_COM_WEBHOOK_URL` env key
- Donation-only revenue model: Western Union / MoneyGram to Ebisa Wakjira Korssa (+251 911 763 270)
- No paid tiers, no Stripe, no Lemon Squeezy, no Chapa
