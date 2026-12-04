# API v1

Base path: `/api/v1`.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/health` | API health check |
| POST | `/invitations` | Create an invitation and issue private management link |
| GET | `/invitations/:id` | Read public invitation data only |
| POST | `/invitations/:id/respond` | Create or update recipient's yes/no response |
| GET | `/manage/:token` | Read private invitation and response details |
| DELETE | `/manage/:token` | Permanently delete invitation, response, and token records |

## Create invitation

Request JSON fields: `sender_name`, `recipient_name`, `message`, `language` (`en`, `fr`, `mg`), `theme` (`sweet`, `modern`, `letter`), `country`, `city`, `venue`, `date`, and `time`.

The response returns a random 128-bit public ID and a separate random 256-bit management token. The management token is returned once at creation; only its SHA-256 hash is stored. Keep the management link private. Anyone possessing it can view or delete the invitation.

## Respond

Request JSON fields: `answer` (`yes` or `no`), optional `date`, `time`, `location`, and `note`. A recipient can update their response.

## Security before production

Add Turnstile verification, per-IP and per-invitation rate limits, strict request-size and field validation, production origin allowlisting, expiry/purge jobs, abuse reporting, and automated security tests. Public invitation responses never include private management credentials. Keep private tokens out of analytics and logs.

The Worker is configured to serve the Vite SPA and API from one origin. Configure the D1 database ID in `apps/worker/wrangler.jsonc` and apply the migration before deployment.
