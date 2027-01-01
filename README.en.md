**English** · [中文](README.md) · [Changelog](CHANGELOG.en.md)

# RushFit · Training & Nutrition

A **local-first** training and nutrition tool. The public app runs without an account or uploading personal records; optionally deploy your own private cloud for sync and ChatGPT.

> It started from a specific annoyance: lifting apps and diet apps are two separate things. You schedule leg day on one, and the other still suggests a low-carb rest day. RushFit lets **one goal drive both training and eating** — switch to "Bulk" and weekly sets per muscle, RIR, rest intervals, cardio, calories and carb timing all move together.

> Current version **v1.1.8 · Build 65** (2027-01-01) · see [Changelog](CHANGELOG.en.md)

Choose a muscle group, exercise or time range in Trends. The list closes after selection. Cancel keeps the previous choice. Body Model uses the muscle map silhouette and shows separate measurements for the trunk and each limb.

## Screenshots

**Schedule · Chinese UI**

![RushFit schedule (Chinese)](screenshots/week-zh.png)

**Schedule · English UI** — switch language under Settings → Language

![RushFit schedule (English)](screenshots/week-en.png)

## What it does

| Module | Details |
|---|---|
| **Today** | The default tab: today's workout card (progress ring, start / continue / review), four nutrition metrics, water, last 7 days activity and a recovery summary |
| **Workout mode** | Start from Today's "Start workout / Continue workout" or the "Workout mode" button on today's panel in the week view: the session clock runs at the top and keeps counting while you switch to Nutrition, Trends and other pages — come back to Training to carry on; current set highlighted, auto-advance after each set, a large rest countdown after each set (can be turned off, and stays off), prev / next exercise; optional feedback at the end |
| **Guided tour** | First open (or when the tour itself is updated) asks for a language, then takes five steps: pick a goal, pick a training method, check your body data, log food, and start from Today. Choosing a goal or method moves on by itself. Everything but the target is dimmed; skippable (or press Esc), and replayable from Settings → About · Backup · Disclaimer → Replay the tour |
| **Goal** | The first card on Templates: cut / tone / bulk / maintain / energy / performance. One tap recalculates calories, protein and carbs, with the method library right below |
| **Schedule** | Week and month views, training days highlighted. Pick the session for any day (full-body A/B, upper/lower, push/pull/legs, or blank) and swap it later |
| **Logging** | Tick sets off, add or remove sets freely, weight and reps carry over from last time. Swipe left to swap or delete, long-press to reorder |
| **Progressive overload** | Each exercise shows "last 57 kg × 10, volume 1710 kg"; when you hit the top of the rep range it suggests "↑ try 62.5 kg" |
| **Muscle plan** | Weekly effective sets for 8 muscle groups (primary 1 per set, assisting 0.5) against your target range, switchable between planned and actually completed, with one-tap catch-up; past weeks show completed sets |
| **RIR & rest** | Target RIR and rest interval on every exercise; tap "Rest 120s" to start a countdown (floating bar, +30 s / skip, beep and vibration) |
| **Body model** | Weight, body fat, muscle mass and segmental data drive a figure plus FFMI / TDEE. Sex is selectable and the body-fat target is editable; activity is split into “daily activity (excl. training)” and “sessions per week” so a desk job can still train five times; works with incomplete data |
| **Nutrition** | Eaten / target / gap, with different targets on training and rest days; daily TDEE split so the weekly total is conserved; sodium tracked against a 5 g salt (2000 mg) ceiling — the sodium naturally present in foods is added automatically, salt and sauces are manual |
| **Editing what you ate** | Long-press a progress bar for 1 s — it thickens and buzzes — then drag left / right to set the value (sodium and calories move in steps of 5, everything else in 1). Prefer tapping? Use the little stepper beside the bar (up/down on desktop, two bigger left/right buttons in the first row on phones) — it always moves by 1. |
| **Nutrition score** | Today's score, the last 7 days and what is left for today are shown all day. A 0–100 score weighted by how far you reach the protein, calorie, carb, fat and fibre references; going over a single one costs nothing. Total calories well above the reference cap the score: over 15% at most 89 (Good), over 30% at most 74 (Fair), over 50% at most 59 (Needs improvement) |
| **What you ate** | Every quick-add is kept, newest first. The latest two are shown; expand to see the whole day. You can remove a single entry (it is subtracted from the total) |
| **Balancer** | Pick the foods you actually have; a weighted least-squares solve returns grams. **Same input, same output, every time.** Tap the lock icon to pin a food; long-press a food to reorder the list or drag it to the top of the page to remove it |
| **Custom food** | Lives right under Quick log — enter macros per 100 g. **Add it once and it works everywhere**: quick log, balancing and the daily quota |
| **Edit a food** | Tap the calories or **Edit** on a food entry to see all seven values for that portion. Tap **Edit values per 100 g** to change the food for new entries and planning. Check **Also update this entry** to recalculate just this entry too. You can also open **Edit values** from the quick log or planner |
| **Export for AI** | Open **Settings → Export for AI** or **Trends → Training trends → Export for AI**. Pick 7, 14 or 30 days, or a custom range of up to 90 days. Choose training, nutrition, recovery and weight. Workout notes and the next seven days of plans are optional. Preview, copy, save TXT / AI-specific JSON or use the system share sheet. Reports are generated locally with no automatic upload. In a recovery check-in, log optional sleep and wake times against the wake date, separately from sleep duration |
| **Phone navigation** | The date and tabs stay available without a separate title row. Swipe up to hide the bottom bar and slightly down to bring it back |
| **Muscle heat map** | Trends → Muscles: a body diagram coloured per muscle group (this week / last 7 / 14 / 30 days), with a ranking and breakdown |
| **Training trends** | Trends → Training trends: exercise history and charts, body-weight trend, weekly capacity and set charts |
| **Recovery** | Trends → Recovery: sleep, fatigue, soreness, readiness and duration × RPE per session, 7 / 14 / 30 / 90-day trends and insights; disable the whole module under Settings → Installed plugins → Recovery |
| **Exercise library** | Schedule → Exercises: 93 movements with muscle-group filters and search; each has still demo photos (start / end frames), a technical lead, a four-step breakdown with common-mistake notes, variations and alternatives, in both languages |
| **Method library** | 19 goal + split + prescription bundles, sorted by your current goal and marked ★; apply the whole thing or just the split |
| **Templates** | Quick edit (top right of the week) saves the current week — or this week + next — as a template, auto-named. In Templates → My templates tap Apply and pick 4 / 8 / 12 weeks; a 1-week template repeats, a 2-week one alternates |
| **Plugins** | Settings → Installed plugins: six built-in toggles (muscle tags **on by default**; Daily portions **off by default**) plus Recovery (on by default), and a tiny API to write your own |
| **Import data** | Under Settings → Write your own you can import body data, custom foods, weigh-ins and past workouts from JSON — it only writes the dates you list and leaves other records alone. The same card holds a **prompt for an AI**: paste it with a screenshot from your scale or a training log and it returns text you can import |
| **English / 中文** | Switch under Settings → Language; the choice is remembered |
| **Font size & theme** | Settings → Display switches font size between 100 / 110 / 120 / 130% (default 110%, the whole layout scales together); appearance can be System / Light / Dark |
| **Updates & offline** | While online the app checks for and downloads new versions quietly in the background — the new version is used on your next open or refresh, with no update prompt interrupting you; when offline a small "Offline" notice appears and the cached page keeps working with all data saved locally |
| **Multi-tab sync** | Open RushFit in as many tabs or windows of the same browser as you like — no more "Saving paused". Save anywhere and every other page picks up the latest records instantly, each keeping its own view |

## Local mode and optional personal cloud / ChatGPT

| Mode | Public local mode (default) | Optional personal cloud |
|---|---|---|
| Access | [GitHub Pages](https://1minmax1-hard.github.io/rushfit/) or standalone HTML | Your own private Sites deployment, `/app/` |
| Data | Current browser; no workout, food or body records uploaded | Your own account, site and database; sync after explicit import |
| AI | Locally generated TXT / JSON for manual sharing | Your own ChatGPT connected to your own MCP tools for date queries and proposals |
| Cost | RushFit itself is free | Sites, database, MCP and ChatGPT availability/quotas depend on your account; membership alone is not a guarantee |

**To get started:** Read the [personal cloud deployment guide](cloud/README.en.md). Export a complete JSON backup first; deploy an independent private site and verify it with an empty database; preview and confirm import at `/import`; then sign in to the same site's `/app/`. Never upload real health records to GitHub. Existing GitHub Pages records are not automatically erased or synced across origins.

- Sync & AI is collapsed by default. Local logging remains available; an already-loaded personal-cloud page can log offline and submit on reconnect. Same-field conflicts require a local/cloud choice.
- `rushfit_knight` and `rushfit_coach` return compact dated summaries. Unconfirmed is not inactivity; a plan is not completion; deferral describes only a plan.
- `rushfit_propose` creates proposals for water, weight or activity status only (valid for ten minutes). Review the before/after change in RushFit and confirm; re-query after a conflict or expiry. AI does not silently write records.
- History, undo and same-database recovery points are available in the private site. Keep independent full backups. The template never connects to the maintainer's private database and does not offer a shared backend.

## Quick start

### On a computer
Download `index.html` and open it in any browser. Everything is stored in that browser's localStorage.

Deploy it (recommended — this is how phones get it)

```bash
git clone https://github.com/1Minmax1-hard/rushfit.git
cd rushfit
# Any static host works: GitHub Pages / Cloudflare Pages / Vercel / Netlify
```

**GitHub Pages**: Settings → Pages → Source `Deploy from a branch` → branch `main`, folder `/ (root)` → Save. You get <https://1minmax1-hard.github.io/rushfit/> in about a minute.

> The repository root is the folder containing `index.html` (this project's `public/` contents). Do not nest another `public/` inside, or the paths and `.github/FUNDING.yml` will break.

> GitHub Pages can be slow or unreachable from mainland China. Cloudflare Pages is usually steadier there; the code is identical.

> Note: in-app browsers (WeChat, Weibo, Instagram) have no "Add to Home Screen", so installing will fail there. Copy the link and open it in a real browser first.

### Install on iPhone / iPad (no App Store needed)

1. Open <https://1minmax1-hard.github.io/rushfit/> in **Safari** (recommended; since iOS 16.4 Chrome, Edge and Firefox work too, same steps. Use this web address, not the `github.com/.../rushfit.git` clone URL)
2. Tap the **Share** button
3. Choose **Add to Home Screen**

It then opens full-screen with no address bar, and **works offline** once loaded (cached by a service worker).

### Install on Android

Open <https://1minmax1-hard.github.io/rushfit/> in **Chrome** (recommended; other mainstream browsers work, but only Chrome — and Samsung Internet on Samsung phones — installs a real standalone app, while Firefox / Edge usually add a plain shortcut). Menu → **Install app** (or "Add to Home screen"). Offline works the same way.

### Backups

Under **Settings → About · Backup · Disclaimer** there is **Export backup / Import backup**. Export weekly — browsers can evict localStorage (long periods without opening, or clearing site data). The export is a complete JSON file **including body data, custom foods and every training / food log**, so importing it on a new phone brings everything back.

If you only want to move body data and the foods you added yourself, use **Settings → Write your own → Import data** instead: it writes those two and leaves your logs untouched. No file yet? Switch to **Prompt**, paste it into an AI with a screenshot of your scale or health app, and use the file it returns.

Minimal format (every field is optional — anything missing will not overwrite what you already have; food values are per 100 g, and `per` is rescaled automatically when it is not 100):

```json
{
  "rushfit": "pack", "v": 1,
  "profile": { "sex": "male", "age": 23, "height": 178, "weight": 72.4,
               "bodyFat": 17.5, "muscleMass": 58.2, "bmr": 1700, "water": 58,
               "visceral": 8, "bone": 3.2, "bfGoal": 15,
               "segTorso": 26.1, "segArmR": 3.2, "segArmL": 3.2, "segLegR": 8.7, "segLegL": 8.6 },
  "foods": [ { "name": "Cafeteria pork belly", "per": 100, "kcal": 330, "p": 12.4, "f": 28, "c": 4.1,
               "fiber": 0.2, "sugar": 2.5, "na": 610 } ],
  "weights": [ { "date": "2026-11-17", "kg": 72.4 } ]
}
```

Foods with the same name are skipped, out-of-range numbers (a 300 cm height, say) are ignored, and a file that contains `logs` (a full backup) will be sent to the Backup import instead.

## Language

Switch the interface under **Settings → Language**; the choice is stored locally.

- Chinese is the complete original version
- English covers the whole UI, terminology, exercise and food names, and every method's prescription and rationale; a few code-sample comments stay in Chinese
- Translation is a maintained text layer (`var EN = {...}`, keyed by the Chinese source string) — adding a new string means adding one dictionary entry, not touching every call site

## Version history

Detailed notes: [English changelog](CHANGELOG.en.md) · [中文更新日志](CHANGELOG.md).

| Version | Highlights |
|---|---|
| **v1.1.8 · Build 65** | Optional personal cloud, cross-device sync, offline pending changes and conflict choices, ChatGPT date queries and confirmed proposals, history/undo/recovery points, compact AI summaries, fixed Today menu. Public app remains local by default. |
| **v1.1.7 · Build 64** | Selected food first in parameter editor, smoother scrolling, ripple cleanup, daily activity states, 14-day deferral with original day changed to rest and freed dates selectable again, AI JSON including water and plan/actual distinction, cache integrity. |
| **v1.1.7 · Build 63** | 93 illustrated exercises, grouped library and multi-word search, add-to-today and undo, chart tooltips and selectors, score/intake layout, dark mode, focus/sizing/date consistency, two-decimal weight, template replacement preserving completed sets, dip muscle correction, slow-network updates. |
| **v1.1.6 · Build 59** | Compact week/month schedule, frequent/pinned foods and portions, searchable pickers, Today weight entry, persistent storage, drag/reorder and undo, separate/collapsible nutrition cards, simpler muscle/cardio/plugin sections, auto-rest timer, larger controls, consistent type/radii, small-screen fixes. |
| **v1.1.5 · Build 58** | English saved-name fixes, latest weight defaults, midnight-spanning sessions, malicious-backup protection, rest timer/volume fixes, English calendar, score caps, navigation and touch feedback, tour and confirmations, regression tests. |
| **v1.1.4 · Build 57** | Trend selectors, cancel preserves selection, repeated-picker fix. |
| **v1.1.3 · Build 56** | Trunk label moved near shoulder to avoid covering model. |
| **v1.1.2 · Build 55** | Picker refocus fix; shared body/muscle-map silhouette and segmented muscle labels/colors. |
| **v1.1.1 · Build 54** | Silent background updates, offline notice and manual check. |
| **v1.1.0 · Build 53** | 61 offline exercise demos with bilingual instructions, multi-tab sync, continuous training clock, today/date behaviors, independent overall soreness. |
| **v1.0.3 · Build 51** | Today/workout/trends/recovery/exercise library, muscle-set accounting, nutrition ledger, cardio counting controls, daily reference safety, dark mode, PWA cache, weekly templates. |
| **v1.0.2** | Training-statistics and backup/import reliability, history snapshots, collapsed goals, nutrition reference and cardio safeguards. |
| **v1.0.1** | Offline navigation and precache reliability, locked ingredient portion fix. |
| **v1.0.0** | First release: training, nutrition, body model, 19 methods, templates, backups, bilingual UI and tour. |

## Data & privacy

- In the default public app, personal records stay in the current browser's `localStorage`, key `rushfit.v1`; network access loads app assets and checks for updates, without an analytics SDK.
- Optional personal-cloud sync requires your own deployment, sign-in and explicit import. Personal records are not uploaded to the maintainer.
- The app ships with **example data** (175 cm / 75 kg / 18%, male, 17% body-fat target) — change it in "Body model"; everything recalculates. Switching to female defaults the target to 24%, and you can still override it
- Changing browsers, clearing cache or uninstalling loses your data — use Export

## Data sources

- **USDA FoodData Central** — public domain (CC0 1.0), e.g. raw/cooked chicken breast (FDC 171077, 171477)
- **China Food Composition Tables, 6th ed.** — rice, noodles, beef, shrimp, eggs, vegetables, fruit (values cited with attribution; the table itself is not reproduced)
- **Free Exercise DB** — exercise demo photos (start / end frames combined), Unlicense public domain — <https://github.com/yuhonas/free-exercise-db>
- **ISSN 2017 position stand** — protein 1.4–2.0 g/kg
- Training prescriptions follow Schoenfeld 2016/2017, Refalo 2023, Robinson 2024, Spiering 2021, Willis 2012, Wender 2022 and others; each is cited in the UI

## Disclaimer

This tool provides general training and nutrition information. It is **not medical advice** and does not replace a doctor or registered dietitian. If you have a medical condition, are taking medication, are pregnant, or are injured, consult a professional first. You use it at your own risk.

## Development

The local app remains one HTML file: styles in `<style>`, logic in `<script>`, no build step. The optional cloud source is in `cloud/`; use Node.js 24 to test/build it.

```
repo root/
├── index.html              # the app (markup + styles + logic + data)
├── manifest.webmanifest    # PWA manifest
├── sw.js                   # service worker (offline cache)
├── icons/                  # app icons
├── screenshots/            # README images
├── CHANGELOG.md            # complete Chinese release history
├── CHANGELOG.en.md         # English release history
├── cloud/                  # optional personal cloud source and deployment guide
├── .github/FUNDING.yml     # sponsor links
├── LICENSE                 # full AGPL-3.0 text
├── README.md               # Chinese readme
└── README.en.md
```

**Writing a plugin** — append an object to the end of `<script>`; slots are `week` / `workout` / `nutrition`:

```js
RushFit.registerPlugin({
  id: 'sodium',
  name: 'Sodium tracker',
  slot: 'nutrition',
  desc: 'High-sodium snacks cause water retention',
  render: function (el) {
    el.innerHTML = '<div class="chip">sodium ≈ 2200 mg / cap 2300 mg</div>';
  }
});
```

State is exposed as `window.RushFit.state`; read `S.logs` / `S.nut` directly.

## Supporting the project

If it helps you, you can buy me a coffee — **entirely optional, and it unlocks nothing**. Every feature is free either way.

**[→ Buy me a coffee (Afdian)](https://afdian.com/a/rushfit)**

GitHub Sponsors is also applied for; once approved, a **Sponsor** button appears in the top right of the repo. Neither channel unlocks anything.

No money is fine. These help more:

- **File an issue** — a wrong number, a confusing sentence, a missing exercise. That literally decides what gets fixed next
- **Star the repo** — it is how other people find it
- **Improve the wording** — the English copy is a maintained text layer; awkward phrases are welcome as PRs
- **Tell one friend who trains** — there is no marketing budget, only word of mouth

## License

[AGPL-3.0](LICENSE). Use it, modify it, redistribute it; if you run a **modified version as a network service**, publish your changes.

**Source**: <https://github.com/1Minmax1-hard/rushfit> — this repository is the complete Corresponding Source (`index.html`, `sw.js`, manifest, icons and the full license text; no build step, no hidden dependencies). The app's "Plugins · About" page and the sidebar footer both carry a clickable source link, which satisfies AGPL-3.0 §13's requirement to **prominently offer** the source:

- §13 binds licensees, not the original author, so the author owes nothing here; the links exist so downstream forks inherit the offer.
- If you fork and host this as a website, **keep and update** those two links so they point to the source of the version you actually run. Linking back to upstream alone does not satisfy §13.
- Both local and optional cloud modes follow the repository license; if providing a modified network service, retain access to the corresponding source as required by AGPL-3.0.
