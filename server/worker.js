import { teams } from "../src/teams.js";
import { validateDetails } from "../src/validation.js";

const rolesByTeam = new Map(teams.map(({ id, roles }) => [id, roles]));
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const maxBodyBytes = 16384;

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
  if (Array.isArray(application.selections)) return submitMultiple(application, details, errors, env);
  const { id, team, subRole } = application;
  if (Object.keys(errors).length || typeof id !== "string" || !uuid.test(id) ||
      !rolesByTeam.get(team)?.includes(subRole)) {
    return json({ error: "Invalid sign-up" }, 400);
  }

  const values = [id, details.fullName, details.age, details.cellGroupLeader, details.phone, details.facebook, team, subRole];
  try {
    // An identical retry returns the original ID. An altered request cannot replace its details.
    const stored = await env.DB.prepare(
      `INSERT INTO signups (id, full_name, age, cell_group_leader, phone, facebook, team, sub_role)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)
       ON CONFLICT (id) DO UPDATE SET id = excluded.id
       WHERE signups.full_name = excluded.full_name
         AND signups.age = excluded.age
         AND signups.cell_group_leader = excluded.cell_group_leader
         AND signups.phone = excluded.phone
         AND signups.facebook = excluded.facebook
         AND signups.team = excluded.team
         AND signups.sub_role = excluded.sub_role
       RETURNING id`,
    ).bind(...values).first();
    if (!stored) return json({ error: "Sign-up ID already in use" }, 409);
    return json({ saved: true }, 201);
  } catch {
    console.error(JSON.stringify({ event: "signup_write_failed" }));
    return json({ error: "Unable to save sign-up" }, 503);
  }
}

async function submitMultiple(application, details, errors, env) {
  const { id, selections } = application;
  if (Object.keys(errors).length || typeof id !== "string" || !uuid.test(id) ||
      selections.length < 1 || selections.length > teams.length) {
    return json({ error: "Invalid sign-up" }, 400);
  }
  const selected = new Map();
  for (const entry of selections) {
    if (!entry || typeof entry !== "object" || selected.has(entry.team) ||
        !Array.isArray(entry.roles) || !entry.roles.length ||
        entry.roles.length > (rolesByTeam.get(entry.team)?.length ?? 0) ||
        new Set(entry.roles).size !== entry.roles.length ||
        entry.roles.some((role) => !rolesByTeam.get(entry.team)?.includes(role))) {
      return json({ error: "Invalid roles" }, 400);
    }
    selected.set(entry.team, entry.roles);
  }
  const canonical = teams.filter(({ id: team }) => selected.has(team)).map(({ id: team, roles }) => ({
    team, roles: roles.filter((role) => selected.get(team).includes(role)),
  }));
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify({ ...details, selections: canonical })));
  const fingerprint = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
  try {
    // The root fingerprint makes retries immutable. A conflicting fingerprint
    // violates NOT NULL, so D1 rolls back every ministry row in the same batch.
    await env.DB.batch([
      env.DB.prepare(`INSERT INTO applications (id, fingerprint) VALUES (?1, ?2)
        ON CONFLICT (id) DO UPDATE SET fingerprint =
        CASE WHEN applications.fingerprint = excluded.fingerprint THEN applications.fingerprint ELSE NULL END`)
        .bind(id, fingerprint),
      ...canonical.map(({ team, roles }) => env.DB.prepare(
        `INSERT INTO signups (id, full_name, age, cell_group_leader, phone, facebook, team, sub_role, sub_roles, application_id)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10) ON CONFLICT (id) DO NOTHING`,
      ).bind(`${id}:${team}`, details.fullName, details.age, details.cellGroupLeader,
        details.phone, details.facebook, team, roles[0], JSON.stringify(roles), id)),
    ]);
    return json({ saved: true }, 201);
  } catch {
    try {
      const existing = await env.DB.prepare("SELECT fingerprint FROM applications WHERE id = ?1").bind(id).first();
      if (existing && existing.fingerprint !== fingerprint) return json({ error: "Sign-up ID already in use" }, 409);
    } catch { /* The database failure is reported below without private details. */ }
    console.error(JSON.stringify({ event: "multi_signup_write_failed" }));
    return json({ error: "Unable to save sign-up" }, 503);
  }
}

async function ministryCounts(request, env, url) {
  if (request.method !== "GET") return json({ error: "Method not allowed" }, 405, { Allow: "GET" });

  const key = url.searchParams.get("key");
  if (!env.MINISTRY_COUNTS_KEY || !key || !/^[0-9a-f]{48}$/.test(key)) {
    return json({ error: "Not found" }, 404);
  }
  const encoder = new TextEncoder();
  const [provided, expected] = await Promise.all([key, env.MINISTRY_COUNTS_KEY]
    .map((value) => crypto.subtle.digest("SHA-256", encoder.encode(value))));
  if (!crypto.subtle.timingSafeEqual(provided, expected)) return json({ error: "Not found" }, 404);

  try {
    const { results } = await env.DB.prepare("SELECT team, COUNT(*) AS total FROM signups GROUP BY team").all();
    const totals = new Map(results.map(({ team, total }) => [team, total]));
    const rows = ["Ministry,Sign-ups", ...teams.map(({ id, name }) => {
      return `"${name.replaceAll('"', '""')}",${totals.get(id) ?? 0}`;
    })];
    return new Response(rows.join("\r\n") + "\r\n", {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
        "X-Robots-Tag": "noindex, nofollow",
      },
    });
  } catch {
    console.error(JSON.stringify({ event: "ministry_counts_failed" }));
    return json({ error: "Unable to load ministry counts" }, 503);
  }
}

async function sheetSignups(request, env, url) {
  if (request.method !== "GET") return json({ error: "Method not allowed" }, 405, { Allow: "GET" });

  const fingerprint = env.SHEETS_EXPORT_KEY_SHA256;
  const token = request.headers.get("Authorization")?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];
  if (!fingerprint || !/^[a-f0-9]{64}$/.test(fingerprint) || !token) {
    return json({ error: "Not found" }, 404);
  }
  const expected = Uint8Array.from(fingerprint.match(/../g), (part) => parseInt(part, 16));
  const provided = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  if (!crypto.subtle.timingSafeEqual(provided, expected)) return json({ error: "Not found" }, 404);

  const after = url.searchParams.get("after") ?? "0";
  const cursor = Number(after);
  if (!/^\d{1,16}$/.test(after) || !Number.isSafeInteger(cursor)) {
    return json({ error: "Invalid cursor" }, 400);
  }
  try {
    const { results: rows } = await env.DB.prepare(
      `SELECT q.sequence, s.id, s.team, s.created_at, s.full_name, s.age,
              s.cell_group_leader, s.phone, s.facebook, s.sub_role, s.sub_roles, s.application_id
       FROM signup_sheet_queue AS q
       JOIN signups AS s ON s.id = q.signup_id
       WHERE q.sequence > ?1
       ORDER BY q.sequence
       LIMIT 200`,
    ).bind(cursor).all();
    return json({ rows: rows.map((row) => ({ ...row,
      sub_roles: row.sub_roles ? JSON.parse(row.sub_roles) : (row.sub_role ? [row.sub_role] : []),
    })) }, 200);
  } catch {
    console.error(JSON.stringify({ event: "sheet_export_failed" }));
    return json({ error: "Unable to read sign-ups" }, 503);
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/signups") {
      if (request.method !== "POST") return json({ error: "Method not allowed" }, 405, { Allow: "POST" });
      return submit(request, env, url);
    }
    if (url.pathname === "/api/ministry-counts") return ministryCounts(request, env, url);
    if (url.pathname === "/api/sheet-signups") return sheetSignups(request, env, url);
    if (url.pathname === "/api" || url.pathname.startsWith("/api/") || url.pathname.startsWith("/_worker")) {
      return json({ error: "Not found" }, 404);
    }
    return env.ASSETS.fetch(request);
  },
};
