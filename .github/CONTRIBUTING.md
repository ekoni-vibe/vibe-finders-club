# Contributing to Vibe Finders Club

Thank you for considering a contribution to Vibe Finders Club! This project is 100% free and open-source under the GNU Affero General Public License v3.0 (AGPL-3.0). It is donation-only — there are no paid tiers, no license fees, and no software charges.

## License

This project is licensed under the **GNU AGPL-3.0**. By contributing, you agree that your contributions will be licensed under the same terms.

## Donation Model

Vibe Finders Club is sustained by voluntary donations only:
- **Western Union / MoneyGram** — Ebisa Wakjira Korssa, +251 911 763 270
- Contact via GitHub Issues or Discussions for exact city/country branch details before sending.

No payment collection, invoicing, or license gate exists in this project. The "Usage & Billing" panel is a transparency meter of your own BYOK API cost — never a software charge.

## How to Contribute

### 1. Fork and Clone
```bash
git clone https://github.com/ekoni-vibe/vibe-finders-club.git
cd vibe-finders-club
```

### 2. Install Dependencies
```bash
npm install
cp .env.example .env
# Add your own values to .env (never commit real keys)
```

### 3. Run Tests
Tests are required for all contributions:
```bash
npm test
```
All tests must pass before a PR is reviewed.

### 4. Create a Branch
```bash
git checkout -b feature/your-feature-name
```

### 5. Commit and Push
```bash
git add -A
git commit -m "type(scope): description"
git push origin feature/your-feature-name
```

Then open a Pull Request against `main`.

## Commit Convention

Use conventional commit prefixes:
- `feat:` — new feature
- `fix:` — bug fix
- `chore:` — maintenance, config, docs
- `refactor:` — code restructure without behavior change
- `docs:` — documentation only

## Pull Request Template

Every PR should include:
1. Description of changes
2. Link to related issue (if any)
3. Test results (`npm test` output)
4. Screenshot of UI changes (hosted locally, not on github.com)
5. Confirmation that no secrets were committed

## Code Style

- No comments in code unless explicitly requested
- Follow existing file conventions (indentation, naming, quotes)
- Keep functions small and focused
- All user-facing strings must respect the donation-only model

## Security

Never commit API keys, secrets, or credentials. Keys live in:
- Browser localStorage (client-side only)
- Supabase user metadata (authenticated users)
- Cloudflare Pages environment variables (server-side functions)

See [SECURITY.md](./SECURITY.md) for responsible disclosure.

## Community

- Bug reports and feature requests: GitHub Issues
- Questions and discussion: GitHub Discussions
- Support: See [SUPPORT.md](./SUPPORT.md)
