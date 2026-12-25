# Build plan

Two phases. The webapp (W) is finished and in use before any Android (A) work starts.

A task is finished only when its "Done when" is true. Tests come before code.

## Working mode

Set by the user on 24 December 2026. Claude writes the tests and the plan for each task, carries them out, and moves on to the next task without waiting for approval. After each finished task: `make check` is green, one line goes in `PROGRESS.md`, and the work is committed locally.

Claude stops and asks only when it is critical:

- A limit changes, or a rule changes so that a verdict becomes more lenient. A rule that is unclear is filled in the stricter way, written in `RULES.md`, and reported.
- An existing test case would have to change. Adding cases is fine.
- A new dependency or permission is needed.
- Something would be published, uploaded, paid for, or deleted for good.
- The scope in `SPEC.md` would change.
- A stop point or the phase gate is reached, or a check needs the real phone or the user's judgement. These stay the user's to confirm.

---

# Phase 1: Webapp

**Status, 25 December 2026.** Everything in W1 to W6 and D is built and live. Still open, all for the user:

- W0.3, the 10-morning station check.
- F1 to F7 on the real Redmi, which also closes W4.4 and W5. So far they were only checked in a desktop browser, apart from a first try on the phone.
- The rest of the phase gate below.

`PROGRESS.md` has the details of each task.

## W0. Prove the risky parts first

- **W0.1 Browser access.** One bare page on the real HTTPS host. It gets location and calls all three APIs from `ARCHITECTURE.md` section 6.
  *Done when:* it works in Chrome on the Redmi. If WAQI blocks browser requests, stop and ask: that would need a backend, which changes the design.
- **W0.2 Real API responses.** Save one response from each API for a public landmark, not your home, in `fixtures/`.
  *Done when:* field names in `ARCHITECTURE.md` section 6 are confirmed or corrected, and the preceding-hour rule in `RULES.md` section 8 is confirmed.
- **W0.3 Station check.** Partly done: Menteng (A521365) is live, about 7 km from Ancol. WAQI no longer knows Ancol Timur.
  *Done when:* on 10 mornings at running time you have noted the Menteng reading, its age, and the Ancol reading in the IQAir app. If the GO / CAUTION / SKIP band differs on more than 3, Menteng is not a good stand-in for Ancol.

W0.3 takes 10 mornings, so W1 to W3 may run alongside it.

**Stop point, before W4.** If W0.3 fails, a GO at Ancol would not mean much, on the web or on Android. Decide whether it is still worth building.

## W1. Project and checks

- **W1.1** Create `web/`, `design/` and `fixtures/` as in `ARCHITECTURE.md` section 2.
- **W1.2** Add `make check`: format, lint, unit tests, and generated token files up to date.
  *Done when:* it passes on a clean checkout and fails when a test is broken on purpose.

## W2. Decision engine (`web/src/core/`)

- **W2.1** Failing tests that load `test-vectors.json`.
- **W2.2** One-hour verdict. *Done when:* `hour` cases pass.
- **W2.3** AQI conversion and forecast correction. *Done when:* `aqi_to_pm25` and `correction` cases pass.
- **W2.4** `now` verdict. The `now` cases in `test-vectors.json` were reviewed by the user.
  *Done when:* cases cover all six rules in section 6, including a run crossing midnight, and pass.
- **W2.5** Add `windows` cases the same way, then the window finder.
  *Done when:* cases cover ranking, ties, a day of all SKIP, and trailing missing data, and pass.

`now` and `windows` cases belong in the shared file, not in JavaScript tests, because the Kotlin port must pass the same ones.

## W3. Data

- **W3.1** Turn API responses into verdicts, in the core:
  - Parse the three saved responses, including nulls and a WAQI error.
  - Choose a valid station (`RULES.md` section 4).
  - Build the hour list, with the next-hour shift (section 8) and storms in neighbouring hours (section 1).
  - Put it together into one snapshot.
- **W3.2** Network layer with 10-second timeouts and parallel calls.
- **W3.3** Snapshot and settings storage.
  *Done when:* every web row in `ARCHITECTURE.md` section 7 has a test.

## D. Design draft

Made in a separate Claude Code session, alongside W0 to W3.

- **D1** `DESIGN.md`: the design system. Colours, type, spacing, layout, wording and components.
  *Done:* drafted 24 December 2026.
- **D2** `design/stitch-prompts.md`: prompts for Google Stitch, one per screen.
  *Done:* drafted 24 December 2026.
- **D3** Stitch mockups in `design/mockups/`, one folder per screen: `now`, `calendar`, `factor-details`, `settings`, `widget-preview`.
  *Done:* 24 December 2026. Where a mockup differs from `SPEC.md` or `DESIGN.md`, the documents win. The settings mockup shows a Relaxed profile, other units and a theme switch, which are not in scope.

How it fits: `DESIGN.md` proposes, `design/tokens.json` decides once W4.1 exists, and `design/reference/` holds only the approved screenshots from W6.3. Mockups are a reference to look at, never code to copy.

## W4. Now screen and design

Follow `DESIGN.md` for layout, wording and components, and `design/mockups/` where they exist.

- **W4.1** `design/tokens.json`, filled with the values from `DESIGN.md`, and the script that generates `tokens.css` from it. From here on, `tokens.json` wins if the two differ.
- **W4.2** Now screen with real data, light and dark.
- **W4.3** Settings: token, station IDs, hours, run length, profile, limits, manual place.
- **W4.4** Widget preview page: the 4x2 and 2x2 widgets, drawn at real size with only what `ARCHITECTURE.md` section 5 allows. Measure the real size from a screenshot of any 4x2 and 2x2 widget on the Redmi.
  *Done when:* F1, F2 and F4 pass on the Redmi. **Use it for a week before starting W5.** On 25 December 2026 the user chose to skip the remaining phone checks for now and start W5. The phase gate still needs them.

## W5. Calendar

- **W5.1** 5-day grid with best windows.
- **W5.2** Factor details on tap.
- **W5.3** Next window shown on the Now screen and in the widget preview.
- **W5.4** Installable and opens offline (F6).
  *Done when:* F3 and F6 pass.

## W6. Accuracy check and design freeze

- **W6.1** Log forecasts, and match them with later station readings (`SPEC.md` F5).
- **W6.2** Show forecast hit rate, baseline hit rate, and the count of "Likely good" hours that turned out SKIP.
  *Done when:* F5 passes. Whenever 30 comparisons are reached, apply AC5.3 honestly.
- **W6.3** Freeze the design. Save reference screenshots of every screen and both widget previews, light and dark, in `design/reference/`.
  *Done when:* F7 web criteria pass and the user approves the screenshots.
  *Done:* 25 December 2026. The same day the user chose the fonts (Barlow Condensed and IBM Plex Sans, `DESIGN.md`). The screenshots in `design/reference/` still show Newsreader, the first choice: take them again before A0.

---

# Phase gate

The user confirms all of these before A0:

1. F1 to F7 pass for the webapp on the real Redmi.
2. The webapp has been used for 7 days without showing GO on expired, missing or station-less data.
3. No design or rule changes are pending.
4. The user still wants the widget. If opening the webapp turned out to be enough, stopping here is a finished project.

---

# Phase 2: Android widget

## A0. Prove the widget works on the Redmi

- **A0.1** Bare Glance widget with a refresh button that opens an activity, gets location, and prints the time.
  *Done when:* it works after 24 hours idle with the app closed, with only "While using the app" granted.

**Stop point.** If A0.1 fails, the refresh design changes.

This task does not depend on the webapp. Running it earlier as a throwaway test is allowed, if the user asks for it.

## A1. Project and checks

- **A1.1** Create `android/` with `:core` and `:app`, and versions pinned in the catalog.
- **A1.2** Extend `make check` to Android: format, lint, unit tests, debug build. Extend the token script to generate `Tokens.kt`.
  *Done when:* it passes on a clean checkout and fails when a test is broken on purpose.

## A2. Port the core

- **A2.1** Port `web/src/core/` to `:core`, one file at a time, with the same names. No new behaviour.
  *Done when:* every case in `test-vectors.json` passes in Kotlin, and the file has not changed since the gate.
- **A2.2** Parse the same `fixtures/` responses.
- **A2.3** Network, snapshot and settings storage.
  *Done when:* every Android row in `ARCHITECTURE.md` section 7 has a test.

## A3. Port the design

- **A3.1** 4x2 and 2x2 widgets, light and dark, matching `design/reference/`.
  Known gap: at 200% text the widget preview cuts off words, including CAUTION and the start-by time (manual check 6). Settle how the widget shrinks or drops text in the web preview first.
- **A3.2** Settings screen.
- **A3.3** Refresh activity wired to real data.
- **A3.4** Hourly best-effort job.
- **A3.5** Calendar screen, opened by tapping the widget. Respect the AC5.3 result from the webapp.
  *Done when:* F1 to F4 and AC7.3 pass on the Redmi.

## A4. Agreement check

- **A4.1** For 7 days, refresh the webapp and widget together once a day.
  *Done when:* verdict, reason and expiry agree each time for the same place, or the difference is explained by data that changed between the two refreshes.

---

# Open source (optional, after either phase)

- **O1** README with setup, limits and credits. Choose a licence.
  *Partly done:* the user wrote the README on 25 December 2026. No licence is chosen yet.
- **O2** Email WAQI about public non-profit use.
  *Open.* `SPEC.md` section 7 asks for this before open sourcing, and the repo is already public.
- **O3** Replace the WAQI fixture with made-up values, then scan the full git history for tokens, coordinates and real WAQI responses before publishing.
  *Done:* 25 December 2026, approved by the user. The real response was replaced in every commit and `main` was overwritten.

# Manual checks on the phone

Run the ones for the current phase before closing W4, W5 and A3.

| # | Check | Web | Android |
|---|---|---|---|
| 1 | Airplane mode, then refresh: old data, time and expiry stay | yes | yes |
| 2 | Remove the token: verdict never shows GO | yes | yes |
| 3 | Deny location: manual place is requested, no crash | yes | yes |
| 4 | Leave overnight: the webapp says "Expired", the widget's expiry is visibly in the past | yes | yes |
| 5 | Restart the phone: last data is still there | yes | yes |
| 6 | Largest font size: verdict and expiry are not cut off | yes | yes |
| 7 | Open in airplane mode from the home screen icon: last data shows (from W5.4) | yes | no |
