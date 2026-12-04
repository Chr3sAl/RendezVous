# Roadmap

- [x] Project foundation: pnpm workspace, React, Vite, TypeScript
- [x] Brand surface: responsive landing page and three theme previews
- [x] Multilingual creator wizard with live preview and browser draft autosave
- [x] Recipient experience with yes/no response and date/location preferences
- [x] Private creator management page
- [x] Cloudflare Worker API foundation and D1 migration
- [ ] Connect and verify Cloudflare D1 database in a real account
- [ ] Add Turnstile, rate limits, invitation expiry and abuse reporting
- [ ] Curate Madagascar restaurants and food courts; add global location search
- [ ] End-to-end tests, accessibility review, mobile QA and production launch

## Current deployment blocker
The Worker config intentionally contains a placeholder D1 database ID. Create the D1 database in the Cloudflare account, set its ID, apply migrations, then deploy. The app has not been deployed to a public URL yet.
