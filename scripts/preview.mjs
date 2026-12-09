import { createServer } from "node:http";
import { readFile, mkdir, readdir } from "node:fs/promises";
import { Readable } from "node:stream";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";
import worker from "../server/worker.js";

const source = new URL("../src/", import.meta.url);
const state = new URL("../.local/", import.meta.url);
await mkdir(state, { recursive: true });
const local = new DatabaseSync(fileURLToPath(new URL("preview.sqlite", state)));
const migrations = new URL("../migrations/", import.meta.url);
local.exec("CREATE TABLE IF NOT EXISTS preview_migrations (file TEXT PRIMARY KEY) STRICT");
const applied = new Set(local.prepare("SELECT file FROM preview_migrations").all().map(({ file }) => file));
const pending = (await readdir(migrations)).sort().filter((file) => file.endsWith(".sql") && !applied.has(file));
for (const file of pending) {
  const sql = await readFile(new URL(file, migrations), "utf8");
  local.exec("BEGIN");
  try {
    local.exec(sql);
    local.prepare("INSERT INTO preview_migrations VALUES (?)").run(file);
    local.exec("COMMIT");
  } catch (error) {
    local.exec("ROLLBACK");
    throw error;
  }
}

const types = {
  html: "text/html; charset=utf-8",
  css: "text/css; charset=utf-8",
  js: "text/javascript; charset=utf-8",
  svg: "image/svg+xml",
  webp: "image/webp",
  woff2: "font/woff2",
  jpg: "image/jpeg",
  png: "image/png",
};
const headers = Object.fromEntries((await readFile(new URL("_headers", source), "utf8"))
  .split(/\r?\n/).filter((line) => line.startsWith("  ")).map((line) => {
    const colon = line.indexOf(":");
    return [line.slice(0, colon).trim(), line.slice(colon + 1).trim()];
  }));
const env = {
  DB: {
    prepare(sql) {
      const command = local.prepare(sql);
      return { bind: (...values) => {
        const args = Object.fromEntries(values.map((value, index) => [String(index + 1), value]));
        return { first: async () => command.get(args), execute: () => command.all(args) };
      } };
    },
    async batch(statements) {
      local.exec("BEGIN");
      try {
        const result = statements.map((statement) => ({ results: statement.execute(), success: true }));
        local.exec("COMMIT");
        return result;
      } catch (error) {
        local.exec("ROLLBACK");
        throw error;
      }
    },
  },
  ASSETS: {
    async fetch(request) {
      const pathname = new URL(request.url).pathname;
      const file = pathname === "/" ? "index.html" : pathname.slice(1);
      if (!/^(?:assets\/(?:[\w-]+\/)*[\w-]+\.[a-z0-9]+|[\w-]+\.(?:js|css|html))$/.test(file)) {
        return new Response("Not found", { status: 404 });
      }
      try {
        const body = await readFile(new URL(file, source));
        return new Response(request.method === "HEAD" ? null : body,
          { headers: { ...headers, "Content-Type": types[file.split(".").at(-1)] || "application/octet-stream" } });
      } catch {
        return new Response("Not found", { status: 404 });
      }
    },
  },
};
const port = Number(process.env.PORT || 8788);
const server = createServer(async (req, res) => {
  try {
    const request = new Request(new URL(req.url, `http://${req.headers.host}`), {
      method: req.method,
      headers: req.headers,
      ...(!["GET", "HEAD"].includes(req.method) && { body: Readable.toWeb(req), duplex: "half" }),
    });
    const response = await worker.fetch(request, env);
    res.writeHead(response.status, Object.fromEntries(response.headers));
    res.end(Buffer.from(await response.arrayBuffer()));
  } catch {
    res.writeHead(500).end("Preview request failed");
  }
});
server.listen(port, "127.0.0.1", () => console.log(`Volunteer kiosk preview at http://127.0.0.1:${port}`));
