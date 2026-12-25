# LapCast: product spec

Working name. Status: v3, 24 December 2026, status updated 25 December 2026. The webapp is built and live. Android has not started.

## 1. What it is

A personal running-conditions app that answers two questions:

1. **Can I run now?** GO, CAUTION, SKIP or NO DATA, with the reason.
2. **When should I run?** The best windows over the next 5 days, in a calendar-style grid.

It is built in two phases:

| Phase | Product | Role |
|---|---|---|
| 1 | Webapp | Complete and usable by itself. Settles the rules and the design. |
| 2 | Android home screen widget in Kotlin | Copies the webapp's rules and design, and adds the at-a-glance view. |

Phase 2 starts only after the phase gate in `PLAN.md`.

Target device for both: Redmi Note 13 Pro 5G. The webapp also works in a desktop browser. Personal use. The code has been public on GitHub since 25 December 2026, without a licence so far. Never paid.

## 2. Principles

- **Fixed rules, not AI.** The same inputs always give the same verdict, and every verdict names its cause. Rules live in `RULES.md`.
- **The worst factor wins.** Clean air never cancels out lightning. There is no blended score hiding a danger.
- **Never say "safe".** The app reports conditions against thresholds. It is not medical advice.
- **Missing data is never GO.**
- **Measured and estimated look different.** Forecasts are always labelled as estimates.
- **The webapp owns the design.** `DESIGN.md` describes it, and `design/tokens.json` holds its values. Android copies it and never leads it.

## 3. Factors

| Factor | Source | Can cause |
|---|---|---|
| PM2.5 now | WAQI station (`RULES.md` section 4), Open-Meteo as fallback | CAUTION, SKIP |
| PM2.5 forecast | Open-Meteo, corrected with the station reading | CAUTION, SKIP |
| Ozone | Open-Meteo | CAUTION, SKIP |
| Heat (apparent temperature) | Open-Meteo | CAUTION, SKIP |
| Rain amount | Open-Meteo | CAUTION, SKIP |
| Rain probability | Open-Meteo | CAUTION |
| Thunderstorm | Open-Meteo | CAUTION, SKIP |
| Wind gusts | Open-Meteo | CAUTION, SKIP |
| UV | Open-Meteo | CAUTION |

Not covered: traffic, flooding, street safety, your sleep, fitness or illness. The app must not imply that it knows these.

## 4. Features and acceptance criteria

| Feature | Webapp | Android |
|---|---|---|
| F1 Verdict | Now screen, plus widget preview | Widget |
| F2 Refresh | yes, except AC2.2 and AC2.4 | yes |
| F3 Calendar | yes | yes |
| F4 Settings | yes | yes |
| F5 Accuracy check | yes | no, uses the webapp's result |
| F6 Webapp basics | yes | no |
| F7 Design handoff | AC7.1, AC7.2, AC7.4 | AC7.3 |

### F1. Verdict
- **AC1.1** Shows verdict, main reason, PM2.5, apparent temperature, rain, and the next good window.
- **AC1.2** Shows a clock time for the last update ("Updated 05:40"), not "5 min ago", because the widget cannot count up if Android stops the app. The webapp does the same, so both read alike.
- **AC1.3** GO and CAUTION always show the latest start ("Start by 06:00", `RULES.md` section 6). An old widget is then visibly out of date even if the app was killed. SKIP and NO DATA have no start-by line.
- **AC1.4** Shows station name and distance, or "Estimate, no nearby station".
- **AC1.5** Verdict is readable without colour: word plus icon.
- **AC1.6** The widget works at 4x2 and 2x2, first as a preview in the webapp, then on Android. The 2x2 size shows verdict, start-by time and reason only.

### F2. Refresh
- **AC2.1** Tapping refresh gets location, fetches data and redraws within 15 seconds on a normal connection.
- **AC2.2** (Android) Refresh works after the phone has sat idle for 24 hours with the app closed.
- **AC2.3** On failure the old data stays with its original time and expiry, plus "Refresh failed".
- **AC2.4** (Android) Automatic refresh is attempted about hourly using the last saved location. It is best effort: nothing may depend on it.

### F3. Calendar of running windows
- **AC3.1** Grid of 5 days by hour. Each cell shows its estimated verdict.
- **AC3.2** The best window per day is highlighted, within the user's allowed hours. Today, only windows that have not started yet count.
- **AC3.3** Tapping a cell lists every factor, its value and its verdict.
- **AC3.4** Days 1-2 are labelled "Estimate". Days 3-5 are labelled "Low confidence".
- **AC3.5** Forecast cells say "Likely good", "Maybe", "Skip" or "No data", never "GO".

### F4. Settings
- **AC4.1** Allowed hours (default 05:00-08:00 and 16:00-19:00) and run length (default 60 minutes).
- **AC4.2** Profile: Standard or Sensitive. Sensitive uses stricter air limits.
- **AC4.3** WAQI token entry, stored only on the device (in the webapp, in that browser).
- **AC4.4** Editable PM2.5 limits. Loosening them past the defaults shows a one-line warning.
- **AC4.5** Ordered list of preferred station IDs, pre-filled for Ancol (`RULES.md` section 4).
- **AC4.6** Manual place: name, latitude and longitude, used when location is denied.

### F5. Accuracy check
- **AC5.1** On each refresh, the webapp saves the forecast and the station reading. It compares the current reading with the forecast for this hour made 18 to 30 hours earlier.
- **AC5.2** It shows how often the forecast band was right, against a simple baseline: "same as this hour yesterday". A comparison counts only if there is also a station reading from 23 to 25 hours earlier, so both are judged on the same hours.
- **AC5.3** After 30 comparisons, if the forecast does not beat the baseline, PM2.5 is removed from the calendar and the calendar becomes weather-only. Android follows the same result.
- **AC5.4** The number of comparisons so far is shown. A webapp cannot collect data while closed, so opening it once a day at about the same time takes about a month to reach 30. The phase gate does not wait for this.

### F6. Webapp basics
- **AC6.1** Opens over HTTPS and can be added to the Redmi's home screen as an icon.
- **AC6.2** Opening it refreshes automatically, unless the data is under 10 minutes old.
- **AC6.3** When the expiry passes, the verdict changes to "Expired, refresh" within a minute, without reloading. The same happens on returning to an old tab.
- **AC6.4** Opens without internet and shows the last data with its original time and expiry.
- **AC6.5** Usable at 360 px wide and on a desktop screen.

### F7. Design handoff
- **AC7.1** Every colour, text size, spacing, corner size and verdict word comes from `design/tokens.json`, which starts from the values in `DESIGN.md`.
- **AC7.4** Layout, wording and components follow `DESIGN.md`.
- **AC7.2** The widget preview shows 4x2 and 2x2, light and dark, for all four verdicts, using only what `ARCHITECTURE.md` section 5 allows.
- **AC7.3** (Android) Side by side with `design/reference/`, the wording, colours, icons, order and layout match. Small differences in text rendering are fine.

## 5. Out of scope for v1

Accounts, a server, push notifications, always-on location, syncing between webapp and Android, Play Store release, maps, health data, route planning, AI-written advice, iOS.

## 6. Known limits

1. **The air forecast is coarse.** Outside Europe the model grid is about 45 km wide, has 3-hour steps, and updates every 12 hours. It can show a bad afternoon. It cannot tell your street from the next one. Hourly values between steps carry no extra information.
2. **The station correction is unproven.** It is a sensible guess, which is why F5 exists.
3. **Jakarta-like air may often exceed the default limits.** If the app says SKIP nearly every day, that may be correct. Change limits deliberately, not to get a GO.
4. **The Ancol reading comes from Menteng**, about 7 km inland. Ancol is on the coast, so its air can differ. The webapp and widget must always show "Menteng, 7 km".
5. **Thunderstorm timing is hard to forecast** several days out. Check again before leaving.
6. **The webapp has no glance or background refresh.** It is only as fresh as the last time it was opened. That gap is the reason for phase 2.
7. **Browser storage can be cleared.** Clearing site data removes the token, settings and accuracy log.

## 7. Data terms

- **Open-Meteo:** free for non-commercial use, no key. Limits: 600 calls a minute, 10,000 a day. Credit Open-Meteo and CAMS in the app.
- **WAQI:** needs a personal token. Credit the World Air Quality Index Project and the station's source agency. No paid use, and no redistribution of cached or archived data.
- **Before open sourcing:** WAQI asks for prior email notice for non-profit public use. Each user must bring their own token. Never commit a token, a real API response with your location, or the accuracy log. Replace the saved WAQI response with made-up values before publishing.

## 8. Done means

**Phase 1:** the phase gate in `PLAN.md` is confirmed.

**Phase 2:** all Android acceptance criteria pass on the real Redmi, and the A4 agreement check has passed. In those 7 days the widget never showed GO with missing or station-less data, or without a visible expiry.
