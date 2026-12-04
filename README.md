# Vibe Finders Club

> One repo. Four pipelines. 100% Free & Open Source.

A privacy-first, real estate deal sourcing, underwriting, and CRM matching engine. All features are free for personal, commercial, and enterprise use. Supported by donations.

## The 4 Pipelines
| Pipeline | Target User | Stages |
|---|---|---|
| **Finder / NCND** | Bird dogs, restricted regions | Lead → NCND Signed → Verified → Referral Payout |
| **US Wholesaler** | Domestic wholesalers | Lead → Analysis → Contract → Assignment → Closing |
| **Licensed Agent** | Real estate agents | Lead → Pre-Listing → Active → Under Contract → Closed |
| **Intl Investor** | Remote US LLC holders | Lead → Underwriting → LLC → PM Handoff → Cash Flow |

## Architecture: Bring Your Own Key (BYOK)
You supply your own API keys. We bear zero third-party costs and hold no user data.
- **Supabase**: `SUPABASE_URL` / `SUPABASE_ANON_KEY`
- **AI Triage**: `OPENROUTER_API_KEY` / `GOOGLE_AI_STUDIO_KEY`
- **Email**: `RESEND_API_KEY`
- **Automation**: `MAKE_COM_WEBHOOK_SECRET`

## Support This Project
This project is completely free. If it helps your workflow, consider supporting ongoing development via direct money transfer.

**Western Union / MoneyGram**
- **Receiver Legal Name**: Ebisa Wakjira Korssa
- **Phone**: +251 911 763 270
- *Contact via GitHub Issues for exact city/country branch details before sending.*

**GitHub Sponsors**
[![GitHub Sponsors](https://img.shields.io/github/sponsors/ekoni-vibe)](https://github.com/sponsors/ekoni-vibe)

## Quick Start
```bash
git clone https://github.com/ekoni-vibe/vibe-finders-club.git
cd vibe-finders-club && npm install
cp .env.example .env
node pipeline-agent.js --scrape && npm run dev
```

## Cloudflare Pages Deployment
This project is deployed to Cloudflare Pages at `propfinder.pages.dev`.

### Build & Deploy Locally
```bash
npm run pages:build      # outputs static assets to dist/
npx wrangler pages deploy dist --project-name propfinder
```

### Cloudflare Pages Functions
Serverless webhook handlers live in `/functions/`:
- `functions/api/webhook.js` — POST `/api/webhook` for Airtable/Make.com deal submissions

### Required Environment Variables
Set these in the Cloudflare Dashboard (Pages → Settings → Environment variables):
- `MAKE_COM_WEBHOOK_SECRET` — shared secret for webhook authorization
- `SUPABASE_URL`, `SUPABASE_ANON_KEY` — Supabase BYOK credentials
- `OPENROUTER_API_KEY`, `GOOGLE_AI_STUDIO_KEY` — AI triage keys
- `RESEND_API_KEY` — email delivery key

## License


## License
This project is licensed under the **GNU Affero General Public License v3.0 (AGPL-3.0-only)**. It is 100% free for personal, commercial, and enterprise use. Users who modify and redistribute the software must share their modifications under the same license. No paid license or commercial exception is required.
