import { cp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";

const path = (file) => new URL(file, import.meta.url);
const output = path("../dist/");
await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
for (const file of await readdir(path("../src/"))) {
  await cp(path(`../src/${file}`), new URL(file, output), { recursive: true });
}

// Pages Direct Upload accepts a single Worker module. Keep the shared team
// and validation code in that module as well as in the browser build.
const [teams, validation, worker] = await Promise.all(
  ["../src/teams.js", "../src/validation.js", "../server/worker.js"]
    .map((file) => readFile(path(file), "utf8")),
);
const workerBody = worker.replace(/^import .*;\r?\n/gm, "");
await writeFile(new URL("_worker.js", output), [teams, validation, workerBody].join("\n"));
