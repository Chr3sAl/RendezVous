# API v1

Base path: `/api/v1`.

- `GET /health`: health check.
- `POST /invitations`: create a guest invitation; returns a public ID and one-time private management token.
- `GET /invitations/:id`: public invitation data only.
- `POST /invitations/:id/respond`: create or update the recipient's yes/no response.
- `GET /manage/:token`: private invitation and response data.
- `DELETE /manage/:token`: mark the invitation deleted.

Management tokens are high-entropy random values. Only their SHA-256 hashes are stored in D1. Public invitation IDs and management tokens are distinct. The management token is returned only at creation and must be kept private.

Before production: add Turnstile verification, per-IP and per-invitation rate limits, request size limits, origin allowlisting, expiry/purge jobs, abuse reporting, and automated security tests. Configure `WEB_ORIGIN` and replace the D1 database ID in `wrangler.jsonc` before deployment.
