/** @OnlyCurrentDoc */
const SOURCE = "https://church-volunteer-signup.pages.dev/api/sheet-signups";
const MINISTRIES = {
  "worship": "Worship and Music",
  "facilities": "Facilities",
  "multimedia": "Multimedia",
  "program": "Program",
  "food-beverage": "Hospitality",
  "kids": "Kids",
  "gr": "GR",
  "youth": "Youth",
};
const HEADERS = [
  "Submitted (Manila time)", "Full name", "Age", "Cell group leader",
  "Mobile number", "Facebook account", "Roles", "Application ID", "Contacted", "Remarks",
];
const TOKEN_PROPERTY = "VOLUNTEER_EXPORT_TOKEN";
const CURSOR_PROPERTY = "VOLUNTEER_EXPORT_CURSOR";

function prepareVolunteerSheet() {
  withVolunteerLock_(() => {
    upgradeWorkbook_();

    const props = PropertiesService.getScriptProperties();
    let token = props.getProperty(TOKEN_PROPERTY);
    if (!token) {
      token = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, "").toLowerCase();
      props.setProperty(TOKEN_PROPERTY, token);
    }
    const bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, token);
    const fingerprint = bytes.map((byte) => ((byte + 256) % 256).toString(16).padStart(2, "0")).join("");
    console.info("SHEETS_EXPORT_KEY_SHA256=" + fingerprint);
  });
}

function startVolunteerSync() {
  upgradeVolunteerTracking();
  syncVolunteerSignups();
  withVolunteerLock_(() => {
    if (!ScriptApp.getProjectTriggers().some((trigger) => trigger.getHandlerFunction() === "syncVolunteerSignups")) {
      ScriptApp.newTrigger("syncVolunteerSignups").timeBased().everyMinutes(1).create();
    }
  });
}

function upgradeVolunteerTracking() {
  withVolunteerLock_(() => upgradeWorkbook_());
}

function upgradeWorkbook_() {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  const oldHospitality = book.getSheetByName("Food and Beverage");
  const hospitality = book.getSheetByName("Hospitality");
  if (oldHospitality && hospitality) throw Error("Both Hospitality and Food and Beverage tabs exist. Review before renaming.");
  if (oldHospitality) oldHospitality.setName("Hospitality");
  const tabs = Object.values(MINISTRIES);
  for (const name of tabs) ensureTrackingColumns_(book.getSheetByName(name));
  const overview = book.getSheetByName("Overview");
  const oldImport = overview.getRange("D1");
  if (oldImport.getFormula().startsWith("=IMPORTDATA(")) oldImport.clearContent();
  const headings = overview.getRange("C1:D1").getDisplayValues()[0];
  if ((headings[0] && headings[0] !== "Contacted") || (headings[1] && headings[1] !== "Not contacted")) {
    throw Error("Overview columns C:D already contain other information.");
  }
  overview.getRange("A2:A9").setValues(tabs.map((name) => [name]));
  overview.getRange("A10").setValue("Total team applications");
  overview.getRange("C1:D1").setValues([["Contacted", "Not contacted"]])
    .setFontWeight("bold").setFontColor("#100775").setBackground("#f3f2fb");
  overview.getRange("B2:D10").setFormulas([
    ...tabs.map((tab, index) => [
      "=COUNTA('" + tab + "'!B2:B)",
      "=COUNTIFS('" + tab + "'!B2:B,\"<>\",'" + tab + "'!I2:I,\"Contacted\")",
      "=B" + (index + 2) + "-C" + (index + 2),
    ]),
    ["=SUM(B2:B9)", "=SUM(C2:C9)", "=SUM(D2:D9)"],
  ]);
  overview.setColumnWidth(1, 230);
  overview.setColumnWidth(3, 130);
  overview.setColumnWidth(4, 140);
}

function syncVolunteerSignups() {
  withVolunteerLock_(() => {
    const props = PropertiesService.getScriptProperties();
    const token = props.getProperty(TOKEN_PROPERTY);
    if (!token) throw Error("Run prepareVolunteerSheet before starting the sync.");

    let cursor = Number(props.getProperty(CURSOR_PROPERTY) || 0);
    const deadline = Date.now() + 45000;
    do {
      const response = UrlFetchApp.fetch(SOURCE + "?after=" + cursor, {
        headers: { Authorization: "Bearer " + token },
        muteHttpExceptions: true,
        followRedirects: false,
      });
      if (response.getResponseCode() !== 200) throw Error("Export returned HTTP " + response.getResponseCode());
      const { rows } = JSON.parse(response.getContentText());
      if (rows.length === 0) return;

      const book = SpreadsheetApp.getActiveSpreadsheet();
      const grouped = new Map();
      for (const row of rows) {
        const tab = MINISTRIES[row.team];
        if (!tab) throw Error("A saved application has an unknown ministry.");
        if (!grouped.has(tab)) grouped.set(tab, []);
        grouped.get(tab).push(row);
      }
      for (const [tab, applications] of grouped) appendNewApplications_(book.getSheetByName(tab), applications);

      SpreadsheetApp.flush();
      cursor = rows[rows.length - 1].sequence;
      props.setProperty(CURSOR_PROPERTY, String(cursor));
    } while (Date.now() < deadline);
  });
}

function ensureRoleColumn_(sheet) {
  if (!sheet) throw Error("A ministry tab is missing.");
  const [role, id] = sheet.getRange("G1:H1").getDisplayValues()[0];
  if ((role === "Sub-role" || role === "Roles") && id === "Application ID") {
    if (role !== "Roles") sheet.getRange("G1").setValue("Roles");
    return;
  }
  if (role === "Application ID" && id === "") sheet.insertColumnBefore(7);
  else if (role !== "" || id !== "Application ID") throw Error("Unexpected headers in " + sheet.getName());
  sheet.setColumnWidth(7, 180);
  sheet.showColumns(7);
  sheet.hideColumns(8);
  sheet.getRange("G1").setValue("Roles")
    .setFontWeight("bold").setFontColor("#100775").setBackground("#f3f2fb");
}

function contactRule_() {
  return SpreadsheetApp.newDataValidation().requireValueInList(["Not contacted", "Contacted"], true)
    .setAllowInvalid(false).build();
}

function ensureTrackingColumns_(sheet) {
  ensureRoleColumn_(sheet);
  if (sheet.getMaxColumns() < 10) sheet.insertColumnsAfter(sheet.getMaxColumns(), 10 - sheet.getMaxColumns());
  const headers = sheet.getRange("I1:J1").getDisplayValues()[0];
  if ((headers[0] && headers[0] !== "Contacted") || (headers[1] && headers[1] !== "Remarks")) {
    throw Error("Follow-up columns already contain other information in " + sheet.getName());
  }
  sheet.getRange("I1:J1").setValues([["Contacted", "Remarks"]])
    .setFontFamily("Arial").setFontSize(10).setFontWeight("bold")
    .setFontColor("#100775").setBackground("#f3f2fb");
  sheet.setColumnWidth(7, 280);
  sheet.setColumnWidth(9, 150);
  sheet.setColumnWidth(10, 320);
  sheet.showColumns(7);
  sheet.hideColumns(8);
  sheet.showColumns(9, 2);
  if (!headers[0]) sheet.getRange(2, 9, sheet.getMaxRows() - 1, 1).setDataValidation(contactRule_());
  const last = sheet.getLastRow();
  if (last > 1) {
    const states = sheet.getRange(2, 2, last - 1, 8).getDisplayValues();
    states.forEach((row, index) => {
      if (row[0] && !row[7]) sheet.getRange(index + 2, 9).setValue("Not contacted");
    });
    sheet.getRange(2, 7, last - 1, 1).setWrap(true);
    sheet.getRange(2, 10, last - 1, 1).setWrap(true);
  }
}

function appendNewApplications_(sheet, applications) {
  ensureTrackingColumns_(sheet);
  const last = sheet.getLastRow();
  const existing = new Set(last > 1 ? sheet.getRange(2, 8, last - 1, 1).getDisplayValues().flat() : []);
  const values = applications.filter((row) => !existing.has(row.id)).map((row) => [
    Utilities.formatDate(new Date(row.created_at), "Asia/Manila", "yyyy-MM-dd HH:mm:ss"),
    sheetText_(row.full_name), row.age, sheetText_(row.cell_group_leader),
    sheetText_(row.phone), sheetText_(row.facebook),
    sheetText_((Array.isArray(row.sub_roles) ? row.sub_roles : [row.sub_role ?? ""]).join("\n")), row.id,
    "Not contacted", "",
  ]);
  if (!values.length) return;

  const missingRows = last + values.length - sheet.getMaxRows();
  if (missingRows > 0) sheet.insertRowsAfter(sheet.getMaxRows(), missingRows);
  sheet.getRange(last + 1, 1, values.length, 2).setNumberFormat("@");
  sheet.getRange(last + 1, 4, values.length, 5).setNumberFormat("@");
  sheet.getRange(last + 1, 1, values.length, HEADERS.length).setValues(values);
  sheet.getRange(last + 1, 9, values.length, 1).setDataValidation(contactRule_());
  sheet.getRange(last + 1, 7, values.length, 1).setWrap(true);
  sheet.getRange(last + 1, 10, values.length, 1).setWrap(true);
}

function verifyVolunteerTracking() {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  console.info(JSON.stringify(Object.values(MINISTRIES).map((name) => {
    const sheet = book.getSheetByName(name);
    const last = sheet.getLastRow();
    const rows = last > 1 ? sheet.getRange(2, 2, last - 1, 8).getDisplayValues() : [];
    return { ministry: name, applications: rows.filter((row) => row[0]).length,
      contacted: rows.filter((row) => row[0] && row[7] === "Contacted").length,
      missingStatus: rows.filter((row) => row[0] && !row[7]).length };
  })));
}

function sheetText_(value) {
  return /^[=+@-]/.test(value) ? "'" + value : value;
}

function withVolunteerLock_(action) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    action();
  } finally {
    lock.releaseLock();
  }
}
