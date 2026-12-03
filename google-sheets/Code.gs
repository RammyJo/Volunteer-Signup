/** @OnlyCurrentDoc */
const SOURCE = "https://church-volunteer-signup.pages.dev/api/sheet-signups";
const MINISTRIES = {
  "worship": "Worship and Music",
  "facilities": "Facilities",
  "multimedia": "Multimedia",
  "program": "Program",
  "food-beverage": "Food and Beverage",
  "kids": "Kids",
  "gr": "GR",
  "youth": "Youth",
};
const HEADERS = [
  "Submitted (Manila time)", "Full name", "Age", "Cell group leader",
  "Mobile number", "Facebook account", "Application ID",
];
const TOKEN_PROPERTY = "VOLUNTEER_EXPORT_TOKEN";
const CURSOR_PROPERTY = "VOLUNTEER_EXPORT_CURSOR";

function prepareVolunteerSheet() {
  withVolunteerLock_(() => {
    const book = SpreadsheetApp.getActiveSpreadsheet();
    const ministries = Object.values(MINISTRIES).map((name) => {
      const sheet = book.getSheetByName(name);
      if (!sheet) throw Error("Missing ministry tab: " + name);
      const headers = sheet.getRange(1, 1, 1, HEADERS.length).getDisplayValues()[0];
      const oldLayout = headers[0] === "Ministry" && headers[1] === "Sign-ups" &&
        headers.slice(2).every((value) => value === "");
      if (!oldLayout && headers.join() !== HEADERS.join() && sheet.getLastRow() > 0) {
        throw Error("Unexpected headers in ministry tab: " + name);
      }
      return { sheet, oldLayout };
    });

    for (const { sheet, oldLayout } of ministries) {
      if (oldLayout && sheet.getRange("B2").getFormula().includes("Overview!")) {
        sheet.getRange("A2:B2").clearContent();
      }
      sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS])
        .setFontWeight("bold").setFontColor("#100775").setBackground("#f3f2fb");
      [180, 200, 65, 200, 155, 245].forEach((width, index) => sheet.setColumnWidth(index + 1, width));
      sheet.setFrozenRows(1);
      sheet.hideColumns(7);
    }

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
  syncVolunteerSignups();
  withVolunteerLock_(() => {
    const book = SpreadsheetApp.getActiveSpreadsheet();
    const overview = book.getSheetByName("Overview");
    const formulas = Object.values(MINISTRIES)
      .map((tab) => ["=COUNTA('" + tab + "'!G2:G)"]);
    formulas.push(["=SUM(B2:B9)"]);
    overview.getRange("B2:B10").setFormulas(formulas);
    const oldImport = overview.getRange("D1");
    if (oldImport.getFormula().startsWith("=IMPORTDATA(")) oldImport.clearContent();
    if (!ScriptApp.getProjectTriggers().some((trigger) => trigger.getHandlerFunction() === "syncVolunteerSignups")) {
      ScriptApp.newTrigger("syncVolunteerSignups").timeBased().everyMinutes(1).create();
    }
  });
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

function appendNewApplications_(sheet, applications) {
  if (!sheet || sheet.getRange("G1").getDisplayValue() !== "Application ID") {
    throw Error("A ministry tab is missing or its header changed.");
  }
  const last = sheet.getLastRow();
  const existing = new Set(last > 1 ? sheet.getRange(2, 7, last - 1, 1).getDisplayValues().flat() : []);
  const values = applications.filter((row) => !existing.has(row.id)).map((row) => [
    Utilities.formatDate(new Date(row.created_at), "Asia/Manila", "yyyy-MM-dd HH:mm:ss"),
    sheetText_(row.full_name), row.age, sheetText_(row.cell_group_leader),
    sheetText_(row.phone), sheetText_(row.facebook), row.id,
  ]);
  if (!values.length) return;

  const missingRows = last + values.length - sheet.getMaxRows();
  if (missingRows > 0) sheet.insertRowsAfter(sheet.getMaxRows(), missingRows);
  sheet.getRange(last + 1, 1, values.length, 2).setNumberFormat("@");
  sheet.getRange(last + 1, 4, values.length, 4).setNumberFormat("@");
  sheet.getRange(last + 1, 1, values.length, HEADERS.length).setValues(values);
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
