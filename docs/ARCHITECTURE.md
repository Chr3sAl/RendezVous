# Architecture

## Current foundation
A React + Vite + TypeScript frontend and a Cloudflare Worker API live in a pnpm workspace. Cloudflare Workers Static Assets serves the built SPA and routes API requests to the Worker.

## Workspace
- `apps/web`: landing, invitation builder, public invitation pages, private management pages.
- `apps/worker`: Cloudflare Worker API and D1 access.
- `packages/shared`: shared domain types.
- `packages/translations`: starter English, French, and Malagasy dictionaries.
- `database/migrations`: D1 SQL migrations.

## Security boundaries
1. Creator and recipient experiences are separate features.
2. Public invitation data never includes private management credentials.
3. Public invitation IDs and private management tokens are different values.
4. Management tokens are random 256-bit values; only SHA-256 hashes are stored.
5. Guest creation is the default; neither creator nor recipient needs an account.
6. The recipient can always decline and can update their response.
7. Management links are bearer secrets. Anyone possessing one can view or delete that invitation.

## Before production
Add Turnstile verification, request/IP rate limits, stricter origin allowlisting, expiry and data deletion jobs, abuse reporting, security tests, and an explicit privacy notice. Keep private tokens out of analytics and logs.

## Hosting
Cloudflare Workers with Static Assets and D1 are the target. The D1 database ID is intentionally a deployment placeholder until the owner creates the database in their Cloudflare account. Free-plan quotas and limits must be checked before launch.
