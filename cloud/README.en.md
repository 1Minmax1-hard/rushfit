# RushFit personal cloud setup

[简体中文](README.md)

For one device, keep using the local app. For phone and computer sync or ChatGPT access, set up your own private site below. **Already have a site? Skip to step 5.** The original GitHub Pages app stores a separate copy in each browser and never syncs with the private site.

## 1. Download the source

[Download the complete RushFit ZIP](https://github.com/1Minmax1-hard/rushfit/archive/refs/heads/main.zip) or select **Code → Download ZIP** on the [repository page](https://github.com/1Minmax1-hard/rushfit).

Keep `rushfit-main.zip` zipped. **Attach only this ZIP to ChatGPT.** Keep the JSON backup from step 3 on your device.

## 2. Ask ChatGPT to create your site

Attach the ZIP to a new chat in your account and send the entire prompt below. Access, quotas and costs depend on your account.

```text
Check access to owner-only Sites, D1 and MCP. Stop and explain
if access is missing or payment is required. Never publish publicly.
Extract the full archive. Run npm test in cloud using Node.js 24.
If tests pass, create a new owner-only site and empty database.
Leave existing projects untouched. Keep DB and mcp in .openai/hosting.json
and let the platform assign the project ID. Deploy cloud/dist and
apply the included migrations. Do not use personal records.
Verify owner-only access, an empty database and all three plugin tools.
Report passed and unverified checks. Give me direct links to the import
page /import, daily app /app/ and plugin connection.
```

**Before importing**, verify ownership, owner-only visibility and an empty database. If any is unclear, pause. If only the plugin connection is pending, skip step 4 for now.

## 3. Import your records once

1. In the original browser containing your records, open **Settings → About · Backup · Disclaimer** and export a complete JSON backup. Keep the original. AI reports cannot be imported.
2. On that device, open the private **/import** link from step 2 and select the JSON.
3. **本机恢复校验通过** means the preview is still local. Check the date range and count (including settings), then select **确认首次迁移** to upload.

Wait for **迁移核对通过** (migration verified). Open **/app/**, check a familiar record and bookmark this address.

## 4. Connect ChatGPT (optional)

Open the plugin link from step 2, sign in with the site owner's account and connect. Replace the date below with a day that has records.

```text
Use only my newly connected private RushFit plugin.
Call rushfit_knight for my plan and activity status on YYYY-MM-DD
and rushfit_coach for training and water on the same day.
Return dates, versions and results. Read only. Do not propose changes.
Report failures without filling gaps from memory.
```

Compare the results with that day on the private site. Only synced records are available. An `unknown` status does not establish rest or inactivity.

## 5. Check sync on another device

Open **the same bookmarked /app/ address** on both devices with the same account. Skip reimporting. Next time you save a real entry on your phone, wait for **Settings → Private sync → 已同步** (synced). Bring the computer tab to the foreground and check that the date and value match.

<details>
<summary>Troubleshooting</summary>

- **Setup blocked** — Ask which permission is missing or which test failed. Keep your local app and backup.
- **Import rejected** — Check backup compatibility and at least one dated record. Limits are 8 MB for the file and 1.8 MB after conversion. Keep the original.
- **Result uncertain** — Retry with the same file. If cloud data differs, stop and check the account, site and existing records. Reimporting cannot overwrite or merge different data.
- **Sync pending** — Check the address, account and network. Bring the original tab forward and check for an active workout. Sync normally starts about 1.8 seconds after saving. Resolve each conflict by choosing local or cloud. A loaded page works offline. Reopening requires connectivity and sign-in.
- **Missing plugin data** — Check the connected site, date and sync status before retrying step 4.

</details>

<details>
<summary>Optional changes, recovery and privacy</summary>

`rushfit_propose` can suggest total water cups (250 mL each), weight and activity status. Review up to 20 changes per batch in Private sync → Changes and backups within 10 minutes. Compare values and accept or reject. Query again after a version change. Deletions, bulk operations and restores require additional confirmation.

Preview undo for confirmed AI changes. Use recovery points for ordinary sync. History remains and versions keep increasing. Recovery points share the database, so keep separate complete backups. Use a separate browser profile on shared devices. Do not rely on logout to erase local copies.

</details>

<details>
<summary>Developer notes</summary>

Trust only Sites gateway identity. Never trust identity headers supplied by public clients. Deploy separately per owner. Keep backups, credentials, bound project IDs and dist out of GitHub.

Run `npm test` in cloud with Node.js 24. No dependency installation is needed. Builds read the parent client. Optionally run `node scripts/prepare.mjs` to create a new RushFit-Personal-Cloud folder beside the repository with the client in shell. The destination must not exist. For browser tests run `node scripts/mobile.cjs` with CHROME pointing to Chromium. In-memory SQLite and simulated identities cannot verify real account isolation or mobile sync. See repository LICENSE.

</details>
