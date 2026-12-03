# Champions Community Volunteer Sign-Up

A shared tablet and laptop kiosk for church volunteer sign-ups. Attenders enter their full name, age, cell group leader, mobile number, and Facebook account, then choose a ministry and one of its sub-roles. The kiosk shows the team leads and the follow-up options. Once Cloudflare D1 saves the application, the kiosk clears the form, shows a thank-you screen, and returns to the welcome screen after three seconds.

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

Authorized church staff can use the Cloudflare dashboard. Open **Workers & Pages → D1 → church-volunteer-signup → Studio → signups**. Each row includes the ministry, sub-role, and submission time, along with the five form fields. The public kiosk only accepts sign-ups. Staff follow up by phone or Facebook.

The Google Sheets overview can import ministry totals in CSV format from the kiosk’s count endpoint. Set the production Pages secret `MINISTRY_COUNTS_KEY` to a random 48-character lowercase hexadecimal value and use it as the `key` query parameter for `/api/ministry-counts`. Keep the count URL out of version control. The feed returns ministry names and counts. Keep individual volunteer records in private storage while the spreadsheet grants link access.

For individual rows, keep the Google Sheet restricted. The bound [Apps Script](google-sheets/Code.gs) prepares the ministry tabs and generates an export token in its own Script Properties. Run `prepareVolunteerSheet`, use the printed SHA-256 fingerprint as the production Pages secret `SHEETS_EXPORT_KEY_SHA256`, and redeploy the kiosk. Run `startVolunteerSync` as the spreadsheet owner to backfill applications, switch Overview to count those rows, and install the one-minute sync. For an existing installation, update the bound script and rerun `startVolunteerSync` to add the Sub-role column before publishing a kiosk that collects sub-roles. Keep access to the workbook and bound script limited to people authorized to review applications.

## Add team-lead photos

Save each lead’s approved photo as a WebP or JPEG under `src/assets/leaders/`. Set that person’s `photo` path in [src/teams.js](src/teams.js), for example `photo: "/assets/leaders/imee.webp"`, then rebuild and redeploy. The kiosk displays initials when no photo is configured or it fails to load.

The kiosk uses the supplied Champions Community logo.
