import { teams } from "../src/teams.js";
import { validateDetails } from "../src/validation.js";

const teamIds = new Set(teams.map(({ id }) => id));
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const maxBodyBytes = 4096;

function json(body, status, headers = {}) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", ...headers },
  });
}

async function readJson(request) {
  if (!request.body || Number(request.headers.get("Content-Length")) > maxBodyBytes) {
    throw new Error("Invalid request body length");
  }
  const reader = request.body.getReader();
  const decoded = new TextDecoder();
  let body = "";
  let size = 0;
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBodyBytes) {
        await reader.cancel();
        throw new Error("Invalid request body length");
      }
      body += decoded.decode(value, { stream: true });
    }
    return JSON.parse(body + decoded.decode());
  } finally {
    reader.releaseLock();
  }
}

async function submit(request, env, url) {
  const origin = request.headers.get("Origin");
  if ((origin && origin !== url.origin) || request.headers.get("Sec-Fetch-Site") === "cross-site") {
    return json({ error: "Request origin does not match" }, 403);
  }
  if (request.headers.get("Content-Type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    return json({ error: "JSON required" }, 415);
  }

  let application;
  try {
    application = await readJson(request);
  } catch {
    return json({ error: "Invalid request body" }, 400);
  }
  if (!application || typeof application !== "object" || Array.isArray(application)) {
    return json({ error: "Invalid sign-up" }, 400);
  }
  const { details, errors } = validateDetails(application);
  const { id, team } = application;
  if (Object.keys(errors).length || typeof id !== "string" || !uuid.test(id) || !teamIds.has(team)) {
    return json({ error: "Invalid sign-up" }, 400);
  }

  const values = [id, details.fullName, details.age, details.cellGroupLeader, details.phone, details.facebook, team];
  try {
    // An identical retry returns the original ID. An altered request cannot replace its details.
    const stored = await env.DB.prepare(
      `INSERT INTO signups (id, full_name, age, cell_group_leader, phone, facebook, team)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)
       ON CONFLICT (id) DO UPDATE SET id = excluded.id
       WHERE signups.full_name = excluded.full_name
         AND signups.age = excluded.age
         AND signups.cell_group_leader = excluded.cell_group_leader
         AND signups.phone = excluded.phone
         AND signups.facebook = excluded.facebook
         AND signups.team = excluded.team
       RETURNING id`,
    ).bind(...values).first();
    if (!stored) return json({ error: "Sign-up ID already in use" }, 409);
    return json({ saved: true }, 201);
  } catch {
    console.error(JSON.stringify({ event: "signup_write_failed" }));
    return json({ error: "Unable to save sign-up" }, 503);
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/signups") {
      if (request.method !== "POST") return json({ error: "Method not allowed" }, 405, { Allow: "POST" });
      return submit(request, env, url);
    }
    if (url.pathname === "/api" || url.pathname.startsWith("/api/") || url.pathname.startsWith("/_worker")) {
      return json({ error: "Not found" }, 404);
    }
    return env.ASSETS.fetch(request);
  },
};
