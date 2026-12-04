export interface Env { DB: D1Database; ASSETS: Fetcher; WEB_ORIGIN?: string }
type Locale = "en" | "fr" | "mg";
type Theme = "sweet" | "modern" | "letter";
type JsonBodyResult =
  | { ok: true; value: Record<string, unknown> }
  | { ok: false; status: number; error: string };

const MAX_BODY_BYTES = 8 * 1024;
const json = (data: unknown, status = 200, headers: HeadersInit = {}) => {
  const responseHeaders = new Headers(headers);
  responseHeaders.set("content-type", "application/json; charset=utf-8");
  responseHeaders.set("cache-control", "no-store");
  responseHeaders.set("x-content-type-options", "nosniff");
  responseHeaders.set("x-frame-options", "DENY");
  responseHeaders.set("referrer-policy", "strict-origin-when-cross-origin");
  responseHeaders.set("permissions-policy", "camera=(), microphone=(), geolocation=()");
  return new Response(JSON.stringify(data), { status, headers: responseHeaders });
};
const cors = (request: Request, env: Env) => {
  const origin = request.headers.get("Origin");
  const headers: Record<string, string> = {
    "access-control-allow-methods": "GET,POST,DELETE,OPTIONS",
    "access-control-allow-headers": "content-type",
    "vary": "Origin",
  };
  if (env.WEB_ORIGIN) {
    headers["access-control-allow-origin"] = env.WEB_ORIGIN;
  } else if (origin) {
    headers["access-control-allow-origin"] = origin;
  }
  return headers;
};
const readJson = async (request: Request): Promise<JsonBodyResult> => {
  const contentType = request.headers.get("content-type") || "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return { ok: false, status: 415, error: "Content-Type must be application/json" };
  }
  const declaredLength = Number(request.headers.get("content-length") || 0);
  if (declaredLength > MAX_BODY_BYTES) {
    return { ok: false, status: 413, error: "Request body is too large" };
  }
  const raw = await request.text();
  if (new TextEncoder().encode(raw).byteLength > MAX_BODY_BYTES) {
    return { ok: false, status: 413, error: "Request body is too large" };
  }
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      return { ok: false, status: 400, error: "Request body must be a JSON object" };
    }
    return { ok: true, value: value as Record<string, unknown> };
  } catch {
    return { ok: false, status: 400, error: "Request body contains invalid JSON" };
  }
};
const randomToken = (bytes = 24) => {
  const data = new Uint8Array(bytes);
  crypto.getRandomValues(data);
  return [...data].map((v) => v.toString(16).padStart(2, "0")).join("");
};
const digest = async (value: string) => {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(bytes)].map((v) => v.toString(16).padStart(2, "0")).join("");
};
const clean = (value: unknown, max = 500) =>
  typeof value === "string" ? value.trim().slice(0, max) : "";
const validDate = (value: string) => !value || /^\d{4}-\d{2}-\d{2}$/.test(value);
const validTime = (value: string) => !value || /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
const allowedLocales: Locale[] = ["en", "fr", "mg"];
const allowedThemes: Theme[] = ["sweet", "modern", "letter"];

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const headers = cors(request, env);
    const origin = request.headers.get("Origin");
    if (env.WEB_ORIGIN && origin && origin !== env.WEB_ORIGIN) {
      return json({ error: "Origin not allowed" }, 403, headers);
    }
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });

    const url = new URL(request.url);
    const path = url.pathname.endsWith("/") ? url.pathname.slice(0, -1) : url.pathname;

    try {
      if (path === "/api/v1/health" && request.method === "GET") {
        return json({ ok: true, service: "rendezvous-api" }, 200, headers);
      }

      if (path === "/api/v1/invitations" && request.method === "POST") {
        const parsed = await readJson(request);
        if (!parsed.ok) return json({ error: parsed.error }, parsed.status, headers);
        const body = parsed.value;
        const sender = clean(body.sender_name, 80);
        const recipient = clean(body.recipient_name, 80);
        const message = clean(body.message, 1200);
        if (!sender || !recipient || !message) {
          return json({ error: "sender_name, recipient_name and message are required" }, 400, headers);
        }
        const date = clean(body.date, 20);
        const time = clean(body.time, 10);
        if (!validDate(date) || !validTime(time)) {
          return json({ error: "date or time has an invalid format" }, 400, headers);
        }

        const language: Locale = allowedLocales.includes(body.language as Locale)
          ? (body.language as Locale)
          : "en";
        const theme: Theme = allowedThemes.includes(body.theme as Theme)
          ? (body.theme as Theme)
          : "sweet";
        const id = randomToken(16);
        const managementToken = randomToken(32);
        const tokenHash = await digest(managementToken);
        const now = new Date().toISOString();

        await env.DB.batch([
          env.DB.prepare(
            "INSERT INTO invitations (id, sender_name, recipient_name, message, language, theme, country, city, venue, suggested_date, suggested_time, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, ?)",
          ).bind(
            id, sender, recipient, message, language, theme,
            clean(body.country, 80), clean(body.city, 100), clean(body.venue, 160),
            date, time, now, now,
          ),
          env.DB.prepare(
            "INSERT INTO invitation_secrets (invitation_id, management_token_hash, created_at) VALUES (?, ?, ?)",
          ).bind(id, tokenHash, now),
        ]);

        return json({
          id,
          management_token: managementToken,
          public_path: "/i/" + id,
          management_path: "/manage/" + managementToken,
        }, 201, headers);
      }

      const invitationPrefix = "/api/v1/invitations/";
      if (path.startsWith(invitationPrefix)) {
        const suffix = path.slice(invitationPrefix.length);
        const isResponse = suffix.endsWith("/respond");
        const id = isResponse ? suffix.slice(0, -8) : suffix;
        if (!/^[a-f0-9]{32}$/.test(id)) return json({ error: "Not found" }, 404, headers);

        if (!isResponse && request.method === "GET") {
          const item = await env.DB.prepare(
            "SELECT id, sender_name, recipient_name, message, language, theme, country, city, venue, suggested_date, suggested_time, status, created_at FROM invitations WHERE id=? AND status='active'",
          ).bind(id).first();
          return item
            ? json(item, 200, headers)
            : json({ error: "Invitation not found" }, 404, headers);
        }

        if (isResponse && request.method === "POST") {
          const parsed = await readJson(request);
          if (!parsed.ok) return json({ error: parsed.error }, parsed.status, headers);
          const body = parsed.value;
          const answer = body.answer;
          if (answer !== "yes" && answer !== "no") {
            return json({ error: "answer must be yes or no" }, 400, headers);
          }
          const date = clean(body.date, 20);
          const time = clean(body.time, 10);
          if (!validDate(date) || !validTime(time)) {
            return json({ error: "date or time has an invalid format" }, 400, headers);
          }
          const exists = await env.DB.prepare(
            "SELECT id FROM invitations WHERE id=? AND status='active'",
          ).bind(id).first();
          if (!exists) return json({ error: "Invitation not found" }, 404, headers);

          const now = new Date().toISOString();
          await env.DB.prepare(
            "INSERT INTO responses (invitation_id, answer, selected_date, selected_time, selected_location, note, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(invitation_id) DO UPDATE SET answer=excluded.answer, selected_date=excluded.selected_date, selected_time=excluded.selected_time, selected_location=excluded.selected_location, note=excluded.note, updated_at=excluded.updated_at",
          ).bind(
            id, answer, date, time, clean(body.location, 200), clean(body.note, 500), now, now,
          ).run();
          return json({ ok: true }, 200, headers);
        }
      }

      const managePrefix = "/api/v1/manage/";
      if (
        path.startsWith(managePrefix) &&
        (request.method === "GET" || request.method === "DELETE")
      ) {
        const token = path.slice(managePrefix.length);
        if (!/^[a-f0-9]{64}$/.test(token)) {
          return json({ error: "Invalid management link" }, 404, headers);
        }
        const tokenHash = await digest(token);
        const owner = await env.DB.prepare(
          "SELECT invitation_id FROM invitation_secrets WHERE management_token_hash=?",
        ).bind(tokenHash).first<{ invitation_id: string }>();
        if (!owner) return json({ error: "Invalid management link" }, 404, headers);

        if (request.method === "DELETE") {
          await env.DB.batch([
            env.DB.prepare("DELETE FROM responses WHERE invitation_id=?").bind(owner.invitation_id),
            env.DB.prepare("DELETE FROM invitation_secrets WHERE invitation_id=?").bind(owner.invitation_id),
            env.DB.prepare("DELETE FROM invitations WHERE id=?").bind(owner.invitation_id),
          ]);
          return json({ ok: true }, 200, headers);
        }

        const invitation = await env.DB.prepare(
          "SELECT id, sender_name, recipient_name, message, language, theme, country, city, venue, suggested_date, suggested_time, status, created_at FROM invitations WHERE id=?",
        ).bind(owner.invitation_id).first();
        const response = await env.DB.prepare(
          "SELECT answer, selected_date, selected_time, selected_location, note, created_at, updated_at FROM responses WHERE invitation_id=?",
        ).bind(owner.invitation_id).first();
        return json({ invitation, response }, 200, headers);
      }

      if (!path.startsWith("/api/")) {
        const assetResponse = await env.ASSETS.fetch(request);
        const securedResponse = new Response(assetResponse.body, assetResponse);
        securedResponse.headers.set("x-content-type-options", "nosniff");
        securedResponse.headers.set("x-frame-options", "DENY");
        securedResponse.headers.set("referrer-policy", "strict-origin-when-cross-origin");
        securedResponse.headers.set("permissions-policy", "camera=(), microphone=(), geolocation=()");
        return securedResponse;
      }
      return json({ error: "Not found" }, 404, headers);
    } catch (error) {
      console.error("Rendezvous API error", error);
      return json({ error: "Unexpected server error" }, 500, headers);
    }
  },
};
