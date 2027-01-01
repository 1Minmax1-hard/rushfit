# RushFit changelog

[中文更新日志](CHANGELOG.md). The page and offline cache share a build number; updates download in the background and take effect on refresh or reopening.

## v1.1.8 · 2027-01-01 · Build 65


- Public app remains account-free and local-first; optional personal cloud source and deployment guide let each user deploy an independent private site, database and MCP tools rather than share the maintainer's backend.
- Preview and confirm initial import; repeated import cannot overwrite a different existing dataset. Cross-device sync, version conflicts, pending offline changes and reconnect retry; resolve overlapping fields by choosing local or cloud.
- Private cloud date queries for training plans, activity status, nutrition and recovery. AI can only propose water, weight or activity status changes; proposals expire and require user confirmation. History, undo, recovery points and backup export.
- Local AI reports add today's summary and weekly plan/summary; copy, download or share. Select training, nutrition, recovery, weight and plans; unconfirmed is not inactivity and future days contain plans only.
- Fix Today card's overflow menu to the top-right across layouts; Sync & AI collapsed by default.
- Separate public and cloud sources; aligned PWA cache build number, unchanged local data key.
- Cloud features depend on account access to Sites, database and MCP. Single live test account used synthetic records; multi-account isolation tested with simulated accounts, not yet independently verified with two real accounts. Loaded cloud pages can log offline; initial/reopened cloud pages need network.

## v1.1.7 · Build 64

- Nutrition parameter editor prioritizes selected quick-log food and improves long-list scrolling.
- Ripple stays inside source control and clears on page changes or scroll.
- Daily activity states distinguish unconfirmed, exercised without detail, intentional rest, no exercise and deferral. Choose today through day 14; deferral makes source day a planned rest day, and freed destination dates can be reused; safeguard completed records and undo.
- AI report preview and JSON export distinguish planned and actual data, preserving water records; full backup remains the migration format.
- Keep local storage and offline update integrity verification.

## v1.1.7 · 2026-12-26 · Build 63

- Intake colors and target labels: primary green before target, green on target, gray remaining values; sugar and sodium are limits, not targets.
- Dark mode score ring, brighter gradients and heatmap intensity; consistent 48/56/64 px controls, 8/12 px progress bars, 16 px card padding, larger workout arrows.
- Consistent full/short dates, three font weights and animation durations, shared dark-green timer/toast, higher gray-text contrast, unified green focus outline.
- Today schedule navigation and return from workout place selected day at top; fixed date rows when switching weeks/months/nutrition days.
- Mobile intake compresses seven metrics into two lines each, +/- beside values, macros first. Unified two line-height and five spacing levels.
- Cardio entry scrolls into view on mobile, and on wide screens only if needed.
- Trend range, muscle and exercise selectors expand over content without shifting it; close on selection/outside click. Trend charts (exercise, muscle volume, weight, recovery, four weeks) fit on one screen; tap or drag to see value and change tooltip.
- Daily and seven-day scores visible all day, with remaining intake in same card; incomplete daytime score avoids judgment; remove redundant explanations.
- Add 32 exercises (93 total), each with photos, four steps and mistake warnings: incline dumbbell fly, cable crossover, chin-up, reverse-grip pulldown, inverted row, shrug, Arnold press, machine shoulder press, front raise, cable lateral raise, preacher/incline/concentration/cable curls, cable/dumbbell overhead extensions, kickback, bench dip, close-grip push-up, reverse-grip/single-arm pushdown, machine dip, Russian twist, ab wheel, reverse crunch, step-up, reverse lunge, sumo deadlift, dumbbell RDL, glute bridge, cable kickback and leg-press calf raise.
- Exercise detail pins Add to today and previous weight/reps; adding on rest day creates training day with undo. Shorten details and remove duplicate photo captions/step boxes. Library grouped by muscle, most-used first, previous results, first three/four visible; expandable.
- Multi-word and synonym search (legs, pec deck, RDL) shared with schedule exercise picker; two-decimal weight for entry/import/trend; photo attribution once in library.
- Fix phone schedule/template layout jump and wide-screen decimal clipping; applying templates replaces untouched draft sets/exercises, preserves completed sets, repairs previously inflated plans.
- Dips primary muscles corrected to chest/triceps; slow-network app update timeout increases to two minutes.

## v1.1.6 · 2026-12-23 · Build 59

- Week date and arrows share one line, center returns to current week; compact mobile week row, selected day beneath, plugin cards after workout. Calendar icon toggles month and follows viewed date; bookmark saves one/two weeks, shorter date ranges.
- Nutrition top cards remain fixed when viewing past days; Today log-food jumps to Quick log; longer intake progress bars and larger arrows.
- Only first unfinished exercise initially expanded; each independently expandable. Drag handle reorders directly with edge auto-scroll and undo.
- Four most frequent foods (90-day frequency), up to six pinned foods first, tap to add last portion and undo; long-press sets fixed portion (up to 500 g), can revert to last-use portion.
- Searchable food/exercise selection; muscle/subgroup filters and existing exercises last. Today weight entry shares body model records. Request persistent browser storage on installed app.
- Remove redundant energy/reference explanations; energy estimate in body model; shorten day label. Quick log separate card with reset; past-day food labels corrected.
- Compact five-column weekly average volume; hide empty metrics and redundant text. Balance ingredients/variants/reorder/delete behind More; schedule cards omit volume and show previous weight/reps/date only.
- Cardio form expands only when needed and closes after logging; muscle plan simplified to eight bars and catch-up button; installed plugins collapsed with enabled count; daily portion card shows four portions and collapses adjustments.
- Existing-record users no longer automatically see updated tour; scores initially shown in evening or after 90% intake (changed in Build 63); food ledger shows latest two by default.
- Workout weight/reps 20 px, exercise switches below Complete set; auto-rest enabled by default with remembered toggle; stop rest and scroll to End workout after final set.
- Primary/secondary button hierarchy; six font sizes and three radii, small font at least 12 px. Fix mobile Trends tabs/selector arrow clipping, weekly average headers, quick-edit expansion persistence, mixed-language posterior-leg label and month columns/large-text wrapping.

## v1.1.5 · 2026-12-23 · Build 58

- English translated names no longer persisted; repair old known exercise names, custom food names cannot be recovered automatically. Preserve user-entered names.
- Prefill most recent weight even for previously viewed dates, don't overwrite edited sets; added exercises start with three sets.
- Session can cross midnight, attributed to starting day until 04:00; resume after closing page. Prevent script execution from malicious backups.
- Preserve +30s rest across reload; immediately recalculate volume when completed weights change; preserve plugin click handlers; fix English calendar title.
- Nutrition score cap for excess above 15% reference. Larger controls (at least 48 px), equal-width segmented controls, large date arrows and return-to-current shortcuts; mobile full-row sets and fixed Complete set action.
- Ripple feedback on controls/calendar/plugins respecting reduced-motion; +/- intake controls, larger water cups with tap-back, full-row plugin toggles.
- New language-first five-step guide, auto-advance after choice, Today on finish; updated guide could reappear once (later refined).
- Confirm clearing completed sets and deleting templates; use in-page confirmation buttons. Add npm regression tests.

## v1.1.4 · 2026-12-21 · Build 57

- Trend, weight and heatmap selectors close on choice, cancel preserves old value; native select fallback on old browsers.
- Preserve active selector on muscle/exercise changes to avoid repeated dialog after refresh; body model unchanged since Build 56. No training data, nutrition algorithm or backup format changes.

## v1.1.3 · 2026-12-21 · Build 56

- Move body model trunk measurement outside torso to upper-right shoulder with a short leader; page and cache build 56.

## v1.1.2 · 2026-12-21 · Build 55

- Avoid re-focusing native selectors after redraw in exercise trends, weight, heatmap, recovery and exercise picker.
- Body model uses muscle-map silhouette with segmented muscle colors relative to reference and kg labels for trunk and limbs; remove redundant color legend; page and cache build 55.

## v1.1.1 · 2026-12-21 · Build 54

- Remove update banner and buttons; silent background download and activation, no interruption, refresh/reopen to use.
- Keep offline notice and manual check in Settings; page and cache build 54.

## v1.1.0 · 2026-12-21 · Build 53

- All 61 exercises have start/end still demos from Free Exercise DB (Unlicense), embedded WebP for offline use; bilingual technique, four steps, mistakes, variants/substitutions; stick figure fallback if photo missing.
- Remove exclusive navigator.locks; localStorage is source of truth, tabs save and redraw without moving each other's view.
- Continuous workout clock across tabs/views; resume aggregates elapsed time, confirm early end and stop rest.
- Consistent Today date format; no future nutrition dates; opening or resuming after midnight returns to Today. Overall soreness independently assessed from local soreness.
- Update app to 1.1.0 and cache to Build 53; remove old caches; embedded single page about 1.93 MB.

## v1.0.3 · 2026-12-20 · Build 51

- Today, workout mode, recovery analysis, muscle heatmap, training trends and exercise library; five-tab navigation.
- Muscle-volume accounting: primary set 1, assisting 0.5; no double-counting a primary muscle group. Separate calorie ledger, nutrition ledger and planned/included cardio calories; daily nutritionSafety.
- System/light/dark appearance; PWA offline shell using scope/build cache and matching page metadata; save week templates and apply for 4/8/12 weeks.

## v1.0.2 · 2026-12-14

- Improve training statistics, persistence and import; safeguard history. Six goals on first setup, collapse to current selection afterward.
- Refactor training volume, safe backup and storage, historical snapshots, nutrition reference and cardio safeguards, intake ledger.

## v1.0.1

- Network-first navigation with 1.5-second cache fallback, precache individually; preserve locked ingredient grams across selections/portion changes; line-style lock icon.

## v1.0.0

- First stable single-file local release without account/server: schedule, logging, overload hints, muscle volume, RIR/rest, 19 methods, body model, nutrition, food balancing, custom foods, templates, import/export, Chinese/English and six-step guide.
