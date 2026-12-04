# Rendezvous

**Make the first move unforgettable.**

A multilingual, guest-first invitation experience. English, French, and Malagasy from the start.

## Current features
- Responsive, romantic landing page
- English, French, and Malagasy interface selection
- Four-step invitation builder with live preview and browser draft autosave
- Three themes: Sweet Romance, Modern Love, and Love Letter
- Public recipient route with yes/no response and date planning
- Private creator management route
- Cloudflare Worker API and D1 schema for invitation storage

## Stack
- React 19 + Vite + TypeScript
- Tailwind CSS 4, Framer Motion, Lucide
- pnpm workspaces
- Cloudflare Workers + D1 + Workers Static Assets

## Local development
Requires Node.js 22+ and pnpm 10+.

```bash
pnpm install
pnpm dev
```

The API requires a Cloudflare D1 database binding. Configure the database ID in `apps/worker/wrangler.jsonc` before running or deploying the Worker.

## Deployment outline
1. Build the web app: `pnpm build`.
2. Create a D1 database using Wrangler and copy its ID into `apps/worker/wrangler.jsonc`.
3. Apply migrations: `pnpm --filter @rendezvous/worker exec wrangler d1 migrations apply rendezvous-db --remote`.
4. Set the `WEB_ORIGIN` Worker variable to the production origin.
5. Deploy: `pnpm --filter @rendezvous/worker deploy`.

See `docs/ARCHITECTURE.md`, `docs/API.md`, and `docs/ROADMAP.md`.
