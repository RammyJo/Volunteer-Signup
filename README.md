# Champions Community Volunteer Sign-Up

A shared tablet and laptop kiosk for church volunteer sign-ups. Attenders enter their full name, age, cell group leader, mobile number, and Facebook account, then choose one or more serve teams and one or more roles in each team. The kiosk shows the selected roles and each team's heads. Once Cloudflare D1 saves every selection, the kiosk clears the form, shows a thank-you screen, and returns to the welcome screen after three seconds.

## Android touchscreen TV

An installable **Champions Serve** APK and installation instructions are available in [releases/android](releases/android/). Its Android source is in [android](android/). The native app opens the same live TV kiosk, supports Android TV and regular Android launchers, and keeps the display awake while open.

Open `https://church-volunteer-signup.pages.dev/?tv=1` in the TV's updated Android browser. TV mode uses larger controls and a built-in touch keyboard, so a physical keyboard is optional. Tap **Full screen** to hide browser controls where supported. Wake lock is requested while TV mode is active; configure the TV's own sleep timer if its browser does not support wake lock. TV mode can also be enabled or disabled on the welcome screen. The mode remains in the URL across kiosk resets; applicant information is never saved in browser storage. Internet is required to save applications. This is a browser kiosk, not an Android APK, and actual hardware must be checked on the target TV.

## Run locally

Use Node.js 24 or later. There are no package dependencies.

```sh
node scripts/preview.mjs
```

Open http://127.0.0.1:8788. The preview uses a local SQLite database at `.local/preview.sqlite`. Enter sample details only.

## Deploy to Cloudflare Pages

1. Create a Cloudflare D1 database and apply [the migrations](migrations/) once each in filename order.
2. Create a Cloudflare Pages project with `main` as its production branch. In the production settings, add the D1 binding `DB` and select the sign-up database. Use a separate database for any preview branch where you enable submissions.
3. Run `node scripts/build.mjs`. Deploy the resulting `dist` directory with Cloudflare Pages. It includes the `_worker.js` runtime module for the submission endpoint. For Git-integrated deployments, set the build command to `node scripts/build.mjs` and the output directory to `dist`.

## Review applications

Authorized church staff can use the Cloudflare dashboard. Open **Workers & Pages → D1 → church-volunteer-signup → Studio → signups**. Each row represents one ministry application and includes all selected roles in `sub_roles`, the first role in legacy `sub_role`, the shared `application_id`, and the five form fields. Multi-team submissions commit together and identical retries do not create duplicates. Existing single-role clients remain supported.

The private Google Sheet shows one row per applicant per ministry, with all selected roles together. Staff can change **Contacted** from **Not contacted** to **Contacted**, and enter free-text **Remarks**. Syncing only appends new application IDs and preserves staff edits. Overview counts applicants by full name, including paper registrations entered without an application ID. Its total counts team applications, so a person who chooses two ministries appears twice in that total.

The Google Sheets overview can import ministry totals in CSV format from the kiosk’s count endpoint. Set the production Pages secret `MINISTRY_COUNTS_KEY` to a random 48-character lowercase hexadecimal value and use it as the `key` query parameter for `/api/ministry-counts`. Keep the count URL out of version control. The feed returns ministry names and counts. Keep individual volunteer records in private storage while the spreadsheet grants link access.

For individual rows, keep the Google Sheet restricted. The bound [Apps Script](google-sheets/Code.gs) prepares the ministry tabs and generates an export token in its own Script Properties. Run `prepareVolunteerSheet`, use the printed SHA-256 fingerprint as the production Pages secret `SHEETS_EXPORT_KEY_SHA256`, and redeploy the kiosk. Run `startVolunteerSync` as the spreadsheet owner to backfill applications and install the one-minute sync. On an existing installation, apply migration `0004_multiple_roles.sql`, update the bound script, and run `startVolunteerSync`. The upgrade renames Food and Beverage to Hospitality, adds Roles, Contacted and Remarks, and preserves existing rows, application IDs, script properties, and collaborator permissions. `verifyVolunteerTracking` logs counts without exposing applicant details. Keep access to the workbook and bound script limited to authorized staff.

## Add team-lead photos

Save each lead’s approved photo as a WebP or JPEG under `src/assets/leaders/`. Set that person’s `photo` path in [src/teams.js](src/teams.js), for example `photo: "/assets/leaders/imee.webp"`, then rebuild and redeploy. The kiosk displays initials when no photo is configured or it fails to load.

The kiosk uses the supplied Champions Community logo.
