# Security Policy

## Supported Versions

| Version | Supported |
|---------|-----------|
| v1.1.0  | ✅        |
| < v1.1.0| ❌        |

## Reporting a Vulnerability

Please report security vulnerabilities via email to:

**ebisawakjira1@gmail.com**

Do **not** open a public GitHub issue for security vulnerabilities.

## What to Include

- Description of the vulnerability
- Steps to reproduce
- Affected file(s) and line number(s)
- Suggested fix (if any)
- Your contact information

## Response Timeline

- Initial acknowledgment: within 72 hours
- Status update: within 7 days
- Resolution or workaround: as soon as feasible

## Scope

- `index.html` — client-side Alpine.js application
- `lib/supabase.js` — Supabase client configuration
- `functions/api/webhook.js` — Cloudflare Pages Function
- All `.js` files in the repository root

## Out of Scope

- Third-party services (Supabase, Resend, OpenRouter, Google AI Studio, Cloudflare)
- User-supplied API keys (BYOK model — users are responsible for their own keys)

## Recognition

Security reporters will be acknowledged in the project's release notes (with permission).

## Donation-Only Notice

This project is donation-only. Security research is voluntary and uncompensated. Consider supporting ongoing development via Western Union / MoneyGram to Ebisa Wakjira Korssa (+251 911 763 270).
