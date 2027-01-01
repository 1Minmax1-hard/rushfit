# RushFit personal cloud

GitHub Pages remains local-only by default. To query or propose changes from your own ChatGPT, deploy an independent private site, database and MCP tools under your own account. Never commit backups, credentials or bound project IDs to GitHub.

## Setup

1. In the local app export a complete JSON backup under Settings → About → Backup → Disclaimer and keep an independent copy. AI reports are not migration backups. The import accepts up to 8 MB, with a 1.8 MB post-conversion data limit.
2. Use the standalone RushFit-Personal-Cloud source or the repository's `cloud/` directory. Run `node scripts/prepare.mjs` from this directory to generate a standalone source folder. Use an account that supports private Sites, D1 and MCP. Ask your own ChatGPT to create a **new private** Sites project using the attached source, bind the database and MCP in `.openai/hosting.json` with platform-issued project IDs, run `npm test`, deploy `dist`, apply database migrations, and verify identity and empty-database access first. Never upload real data without your confirmation.
3. Open your new private site's `/import`, select your full backup, review its preview and confirm the first import. Existing different data is not overwritten by repeated imports. Continue logging at the same site's `/app/`; on another device sign into the same account and open that address without importing again. GitHub Pages is a separate origin and its local copy remains independent.
4. Connect your site's MCP tools to your own ChatGPT. Ask `rushfit_knight` for a specified day's training plan, activity status and version, or `rushfit_coach` for training, water and recovery summaries. Unsynced records are not available to tools. Unknown is not inactivity.
5. In Settings → Private sync, check the status. Changes normally send after about 1.8 seconds; reopening/foregrounding retries. Wait for conflicts to clear; offline logging is supported after the page is loaded, but initial loading or reopening requires network. Confirm successful sync before switching device. Same-item conflicts are resolved by choosing local or cloud.
6. `rushfit_propose` accepts water totals (250 mL increments), weight and activity status proposals; up to 20 items each, valid for ten minutes. Review before/after in Private sync → Changes and backups, then confirm or reject. Undo/restore must be confirmed; version conflicts require fresh queries. Confirmed AI edits create a snapshot; ordinary sync uses recovery points. History is retained and the version remains monotonic.

## Privacy and limitations

Requires platform identity; no public shared multi-tenant backend. Each user deploys independently and the site isolates data by signed-in identity. Devices use isolated browser storage; logout clears that site's browser cache of private records. Cloud history and recovery points belong to the same database; save separate complete JSON backups to protect against site loss. Do not treat this template as a shared service for untrusted users.

Sites, plugin access, quotas and any costs depend on your account. Your deployment does not use the maintainer's personal cloud. Real two-account isolation has not yet been verified on separate accounts; local tests simulate independent identities.

## Test and build

Node.js 24. Run `npm test` here; optional browser suite: `node scripts/mobile.cjs` (`CHROME` environment variable can specify Chromium). Tests use in-memory SQLite and synthetic identities instead of actual sign-in or device verification. Build reads the public app from the parent or `shell/` directory in the standalone package. Do not commit generated `dist/`. License: see repository LICENSE.
