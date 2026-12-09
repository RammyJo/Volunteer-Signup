import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { DatabaseSync } from "node:sqlite";
import { createHash, timingSafeEqual } from "node:crypto";
import vm from "node:vm";
import worker from "../server/worker.js";
import { teams } from "../src/teams.js";

const db = new DatabaseSync(":memory:");
const migrations = new URL("../migrations/", import.meta.url);
for (const file of (await readdir(migrations)).filter((file) => file.endsWith(".sql")).sort()) {
  db.exec(await readFile(new URL(file, migrations), "utf8"));
}
if (!crypto.subtle.timingSafeEqual) Object.defineProperty(crypto.subtle, "timingSafeEqual", { value: (a, b) => timingSafeEqual(Buffer.from(a), Buffer.from(b)) });
const key = "a".repeat(64);
let failTeam;
const env = {
  SHEETS_EXPORT_KEY_SHA256: createHash("sha256").update(key).digest("hex"),
  DB: {
    prepare(sql) {
      return { bind(...values) {
        const args = Object.fromEntries(values.map((value, i) => [i + 1, value]));
        return {
          first: async () => db.prepare(sql).get(args),
          all: async () => ({ results: db.prepare(sql).all(args) }),
          execute() {
            if (failTeam && sql.includes("INSERT INTO signups") && values[6] === failTeam) throw Error("Simulated database failure");
            return { success: true, results: db.prepare(sql).all(args) };
          },
        };
      } };
    },
    async batch(statements) {
      db.exec("BEGIN");
      try {
        const rows = statements.map((statement) => statement.execute());
        db.exec("COMMIT");
        return rows;
      } catch (error) { db.exec("ROLLBACK"); throw error; }
    },
  },
};
const details = { fullName: "Test Applicant", age: 25, cellGroupLeader: "None", phone: "09123456789", facebook: "=1+1" };
const send = (body) => worker.fetch(new Request("https://kiosk.example/api/signups", {
  method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...details, ...body }),
}), env);
const selections = [{ team: "worship", roles: ["Bass", "Vocals"] }, { team: "food-beverage", roles: ["Cook", "Food Prep"] }, { team: "kids", roles: ["Teacher"] }];
const id = crypto.randomUUID();
for (const bad of [[], [{ team: "worship", roles: [] }], [{ team: "worship", roles: ["Cook"] }],
  [{ team: "worship", roles: ["Bass", "Bass"] }], [selections[0], selections[0]], [{ team: "other", roles: ["Bass"] }]]) {
  assert.equal((await send({ id, selections: bad })).status, 400);
}
assert.equal(db.prepare("SELECT COUNT(*) n FROM signups").get().n, 0);
failTeam = "kids";
assert.equal((await send({ id, selections })).status, 503);
assert.equal(db.prepare("SELECT COUNT(*) n FROM signups").get().n, 0);
assert.equal(db.prepare("SELECT COUNT(*) n FROM applications").get().n, 0);
failTeam = undefined;
assert.equal((await send({ id, selections })).status, 201);
assert.equal((await send({ id, selections: selections.toReversed().map((x) => ({ ...x, roles: x.roles.toReversed() })) })).status, 201);
assert.equal(db.prepare("SELECT COUNT(*) n FROM signups").get().n, 3);
assert.equal(db.prepare("SELECT COUNT(*) n FROM signup_sheet_queue").get().n, 3);
assert.equal((await send({ id, selections: [{ team: "gr", roles: ["Elements"] }] })).status, 409);
assert.equal(db.prepare("SELECT COUNT(*) n FROM signups").get().n, 3);
assert.equal((await send({ id, selections, fullName: "Changed applicant" })).status, 409);
const response = await worker.fetch(new Request("https://kiosk.example/api/sheet-signups", { headers: { Authorization: "Bearer " + key } }), env);
const { rows } = await response.json();
assert.deepEqual(rows.map(({ sub_roles }) => sub_roles), selections.map(({ roles }) => roles));
assert.equal((await worker.fetch(new Request("https://kiosk.example/api/sheet-signups"), env)).status, 404);
for (const team of teams) {
  assert.equal((await send({ id: crypto.randomUUID(), selections: [{ team: team.id, roles: team.roles }] })).status, 201);
}
assert.equal((await send({ id: crypto.randomUUID(), team: "worship", subRole: "Bass" })).status, 201);

// The real sync code is exercised against a sheet model with existing staff notes.
const cells = [["Submitted (Manila time)", "Full name", "Age", "Cell group leader", "Mobile number", "Facebook account", "Sub-role", "Application ID", "Contacted", "Remarks"],
  ["date", "Existing", 30, "None", "09000000000", "None", "Bass", "old", "Contacted", "Spoke Sunday"]];
function range(row, col, count = 1, columns = 1) {
  if (typeof row === "string") {
    const match = row.match(/^([A-Z]+)(\d+)(?::([A-Z]+)(\d+))?$/);
    const number = (s) => [...s].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0);
    return range(+match[2], number(match[1]), +(match[4] ?? match[2]) - +match[2] + 1, number(match[3] ?? match[1]) - number(match[1]) + 1);
  }
  const r = {
    getDisplayValues: () => Array.from({ length: count }, (_, i) => Array.from({ length: columns }, (_, j) => String(cells[row + i - 1]?.[col + j - 1] ?? ""))),
    setValue(value) { return r.setValues([[value]]); },
    setValues(values) { values.forEach((items, i) => items.forEach((v, j) => { cells[row + i - 1] ??= []; cells[row + i - 1][col + j - 1] = v; })); return r; },
  };
  for (const method of ["setFontFamily", "setFontSize", "setFontWeight", "setFontColor", "setBackground", "setDataValidation", "setNumberFormat", "setWrap"]) r[method] = () => r;
  return r;
}
const sheet = { getRange: range, getLastRow: () => cells.length, getMaxRows: () => 1000, getMaxColumns: () => 26,
  getName: () => "Worship and Music", setColumnWidth() {}, showColumns() {}, hideColumns() {},
};
const rule = { requireValueInList() { return this; }, setAllowInvalid() { return this; }, build() { return {}; } };
const context = vm.createContext({ SpreadsheetApp: { newDataValidation: () => rule }, Utilities: { formatDate: () => "date" }, sheet, rows });
vm.runInContext(await readFile(new URL("../google-sheets/Code.gs", import.meta.url), "utf8"), context);
vm.runInContext("appendNewApplications_(sheet, rows)", context);
assert.equal(cells.length, 5);
assert.equal(cells[1][8], "Contacted");
assert.equal(cells[1][9], "Spoke Sunday");
assert.equal(cells[2][6], "Bass\nVocals");
assert.equal(cells[2][4], "09123456789");
assert.equal(cells[2][5], "'=1+1");
assert.equal(cells[2][8], "Not contacted");
cells[2][8] = "Contacted";
cells[2][9] = "Follow up next week";
cells.push(["date", "Paper registrant", 29, "None", "09000000000", "None", "Vocals", "", "", "From paper"]);
vm.runInContext("appendNewApplications_(sheet, rows)", context);
assert.equal(cells.length, 6);
assert.equal(cells[2][8], "Contacted");
assert.equal(cells[2][9], "Follow up next week");
assert.equal(cells[5][8], "Not contacted");
assert.equal(cells[5][9], "From paper");
assert.equal(teams.find(({ id }) => id === "food-beverage").name, "Hospitality");
assert.deepEqual(teams.find(({ id }) => id === "kids").leaders, ["janine"]);
console.log("Multi-team saves, all roles, atomic rollback, immutable retries, legacy compatibility, private export, and preservation of contact status/remarks passed.");
