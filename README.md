# LapCast

> **One-word outdoor running verdict with the exact cause, plus a 5-day window planner** — built for quick pre-run checks on mobile and desktop browsers (with a Phase 2 Android widget planned).

![JavaScript](https://img.shields.io/badge/JavaScript-Modules-F7DF1E)
![HTML & CSS](https://img.shields.io/badge/HTML_%26_CSS-No_Build-1B4F8F)
![Node.js](https://img.shields.io/badge/Node.js-Test_Runner-339933)
![Biome](https://img.shields.io/badge/Biome-2.6.12-60A5FA)
![Vercel](https://img.shields.io/badge/Vercel-Static-000000)

LapCast is a static, zero-build, zero-runtime-dependency web app built with plain JavaScript modules, HTML, and CSS that answers "can I run now?" (`GO`, `CAUTION`, `SKIP`, or `NO DATA`) and highlights the best hourly running windows over the next five days. All decision logic lives in an isolated, pure core (`web/src/core/`) so a planned Phase 2 Kotlin/Jetpack Glance Android widget can mirror the same rules and design tokens. Instead of blended scores or AI predictions, it combines live station PM2.5 readings with bias-corrected Open-Meteo forecasts under strict worst-factor rules so missing, expired, or station-less data can never produce a `GO`.

I built LapCast to solve a personal outdoor-running problem while applying and testing an agentic development workflow using Claude Opus 5.6 — which is why repository commits include "co-authored by claude." Product specs, decision rules, phase gates, and engineering guardrails live in-repo (`SPEC.md`, `RULES.md`, `ARCHITECTURE.md`, `PLAN.md`, `AGENTS.md`), and every task must pass `make check` before commit.

**Live:** [lapcast.vercel.app](https://lapcast.vercel.app) · **Repo:** [github.com/tokinohana/LapCast](https://github.com/tokinohana/LapCast)

---

## Architecture

```mermaid
flowchart LR
  Users(["Runner (Mobile & Desktop Browser)"])
  UI["Webapp UI & App Layer<br/>(web/*.html, web/src/)"]
  SW["Service Worker (web/sw.js)"]
  Core["Pure Decision Core<br/>(web/src/core/)"]
  Storage[("localStorage<br/>(snapshot, settings, token, accuracy log)")]
  Geo["Browser Geolocation<br/>(or Manual Place)"]
  OMW["Open-Meteo Weather API<br/>(api.open-meteo.com)"]
  OMA["Open-Meteo Air Quality API<br/>(air-quality-api.open-meteo.com)"]
  WAQI["WAQI Station API<br/>(api.waqi.info)"]

  Users --> UI
  UI --> SW
  UI --> Core
  UI --> Storage
  UI --> Geo
  UI --> OMW
  UI --> OMA
  UI --> WAQI
```

*Refresh flow:* Opening the app, returning to the tab, or tapping Refresh renders the cached snapshot immediately, skips fetching if the snapshot is under 10 minutes old (unless manually refreshed), gets approximate location (10 s timeout on first run, 5 s thereafter, else last saved or manual place), fetches weather, air forecast, and station data in parallel (10 s timeouts), computes verdicts in `web/src/core/`, saves the snapshot and accuracy-log entry, and redraws.

### Key Engineering Decisions
- **Zero-Backend, Zero-Dependency Static Architecture:** Browser CORS access to Open-Meteo Weather, Open-Meteo Air Quality, and WAQI was confirmed upfront with `probe/` (`W0.1`). Using plain JavaScript modules, HTML, and CSS with no framework, build step, third-party scripts, font services, or analytics eliminates server maintenance and limits XSS exposure — important because the user's WAQI token sits in browser `localStorage`.
- **Pure, Portable Decision Core (`web/src/core/`):** Threshold evaluation, AQI-to-PM2.5 interpolation, forecast bias correction, Open-Meteo preceding-hour shifting (`precipitation`, `precipitation_probability`, `wind_gusts_10m`, `weather_code`, `uv_index`), best-window ranking, API parsing, and accuracy matching are pure functions with no DOM, network, storage, or system clock access (the current time is passed in). Dependencies point strictly inward, making rules unit-testable in Node and ready for a 1:1 Kotlin `:core` port with matching function names.
- **Fail-Closed, Worst-Factor Rules Over Blended Scores:** Decisions evaluate raw hourly `pm2_5` rather than 24-hour-averaged `us_aqi`, alongside seven other factors (thunderstorm, ozone, apparent temperature, rain amount, rain probability, wind gusts, and UV index); the worst factor always wins. Station readings must be within 10 km, ≤ 2 hours old, timezone-aware, and not dated more than 10 minutes ahead; valid readings bias-correct later forecast hours with a 12-hour half-life (`0.5 ^ (h / 12)`). Missing data, forecasts older than 12 hours, or changed settings never produce `GO` — station-less runs cap at `CAUTION`, and `GO`/`CAUTION` verdicts carry a `Start by HH:MM` expiry accounting for run length (capped at refresh time + 2 hours).
- **Single-Source Design Tokens & Widget Parity:** `design/tokens.json` is the source of truth for light/dark colors (checked for ≥ 4.5:1 text contrast), typography, spacing, verdict wording, and widget dimensions (`346×176` and `156×176`, measured on the target Redmi device). `scripts/generate-tokens.js` generates `web/src/tokens.css`, `web/src/words.js`, and `web/src/icons.js`, and `make check` fails if any generated file drifts. The widget preview avoids gradients, shadows, blur, animations, and custom fonts so Android Jetpack Glance can match it directly.
- **Privacy-by-Design & Offline-First Shell:** Coordinates are rounded to 2 decimal places (~1 km) before outbound requests, and full WAQI request URLs are never logged because the API takes the token in the URL. `web/sw.js` uses a network-first strategy that caches app files only — never API requests or responses — allowing offline opens to display the last saved snapshot with its original timestamp and expiry.

---

## Modules

| Module | Path | Stack | Purpose |
| :--- | :--- | :--- | :--- |
| **Decision Core** | `web/src/core/` | JavaScript (ES modules) | Pure rules, station selection, AQI conversion, correction, parsing, snapshots, windows, accuracy log matching, and the forecast hit rate. |
| **Web App UI & Platform** | `web/` (`*.html`, `web/src/`) | HTML, CSS, JavaScript, Service Worker | Four screens (`Now`, `Calendar`, `Settings`, `Widget preview`), parallel `fetch` client, geolocation/manual fallback, `localStorage` persistence, and offline shell (`sw.js`). |
| **Tests** | `web/test/` | Node.js built-in test runner | `*.test.js` suites plus `fixtures.js` and `vectors.js` covering core rules, fixture parsing, refresh failures, storage, offline file list, views, and design tokens. |
| **Design System & Token Script** | `design/`, `scripts/generate-tokens.js` | JSON, Node.js, HTML | Design tokens (`design/tokens.json`), icons, Stitch prompts, HTML mockups, approved reference screenshots, and generator outputting `tokens.css`, `words.js`, and `icons.js`. |
| **API Fixtures** | `fixtures/` | JSON | Saved Open-Meteo weather/air responses (public landmark) and a synthetic WAQI station response for parsing tests. |
| **Browser Access Probe** | `probe/` | HTML, JavaScript | Standalone `W0.1` validation page used to verify geolocation and CORS access to all three APIs on mobile Chrome. |

---

## Repository Structure

```text
LapCast/
├── AGENTS.md                  # Agent workflow loop and repository guardrails
├── ARCHITECTURE.md            # Stack, data types, APIs, failure matrix, and privacy model
├── DESIGN.md                  # Design system ("race bib" hierarchy, colours, voice, widgets)
├── PLAN.md                    # Two-phase build plan, working mode, and phase gate
├── PROGRESS.md                # Chronological task, rule-change, and deployment log
├── RULES.md                   # Source of truth for thresholds, formulas, and verdict logic
├── SPEC.md                    # Product spec, acceptance criteria (F1–F7), and known limits
├── Makefile                   # check, lint, test, tokens, tokens-write, and format targets
├── biome.json                 # Biome formatter and linter configuration
├── package.json               # Dev-only manifest (@biomejs/biome 2.6.12; ES modules)
├── test-vectors.json          # Shared test cases for the web and Android cores
├── design/
│   ├── icons/                 # Source SVG icons
│   ├── stitch-prompts.md      # Screen prompts used with Google Stitch
│   ├── tokens.json            # Single source of truth for colours, sizes, and copy
│   ├── mockups/               # Reference HTML mockups (calendar, factor-details, now, settings, widget-preview)
│   └── reference/             # Approved W6.3 screenshots (phone and desktop, light and dark)
├── fixtures/
│   ├── open-meteo-air.json    # Saved Open-Meteo air quality response (public landmark)
│   ├── open-meteo-weather.json # Saved Open-Meteo weather response (public landmark)
│   └── waqi-station.json      # Synthetic WAQI station response
├── probe/
│   ├── index.html             # Standalone W0.1 browser API and geolocation probe
│   └── probe.js               # CORS and geolocation probe script
├── scripts/
│   └── generate-tokens.js     # Generates tokens.css, words.js, and icons.js from design/
└── web/
    ├── index.html             # Now screen
    ├── calendar.html          # 5-day running-window calendar screen
    ├── settings.html          # Settings (hours, profile, limits, stations, place) and forecast accuracy
    ├── widget-preview.html    # 4×2 and 2×2 Android widget design preview
    ├── fonts/                 # Self-hosted Barlow Condensed and IBM Plex Sans, with licences
    ├── manifest.webmanifest   # Installable web app manifest
    ├── sw.js                  # Network-first service worker (app shell only)
    ├── vercel.json            # Vercel static hosting header configuration
    ├── .vercelignore          # Excludes non-app files from deployment
    ├── src/
    │   ├── *.js, *.css        # Page controllers, views, storage, network, location, generated assets
    │   └── core/              # Pure decision engine
    └── test/                  # *.test.js suites, fixtures.js, and vectors.js
```

---

## Local Setup

### Prerequisites
- `Node.js` and `npm` (for `npm ci`, `node --test`, and `scripts/generate-tokens.js`)
- `make` (optional convenience wrapper around the `npm`/`node`/`npx` commands below)
- Optional: a personal [WAQI](https://api.waqi.info) API token entered in the **Settings** screen at runtime (stored only in browser `localStorage`; without a token, LapCast falls back to Open-Meteo and caps verdicts at `CAUTION`). No database, backend, or environment variables are required.

### Install & Run
```bash
# Install dev tool (Biome 2.6.12)
npm ci

# Run the full verification suite (lint/format, unit tests, token drift check)
make check
```

Because `web/` contains static HTML, CSS, and JavaScript modules with no build step, serve `web/` over HTTP/HTTPS with your preferred static server to preview locally (browser geolocation requires HTTPS or a local secure context). Do not edit `web/src/tokens.css`, `web/src/words.js`, or `web/src/icons.js` by hand — update `design/tokens.json` and run `make tokens-write`.

### Tests & Useful Commands
```bash
make check          # Run lint, test, and tokens checks
make lint           # npx --no-install biome ci --error-on-warnings
make test           # node --test "web/test/**/*.test.js"
make tokens         # node scripts/generate-tokens.js --check
make tokens-write   # node scripts/generate-tokens.js
make format         # npx --no-install biome check --write
```

---

## Deployment

- **Webapp (`web/`):** Deployed as static files on **Vercel** (`web/` root only, no build step), live at [lapcast.vercel.app](https://lapcast.vercel.app). `web/vercel.json` configures response headers and `web/.vercelignore` excludes non-app files so docs, tests, and local files are not served.
- **Continuous Deployment:** Vercel is linked to `tokinohana/LapCast` on GitHub — every push to `main` deploys automatically. Run `make check` before pushing.
- **Last Verified Deploy (25 December 2026, `W6.2` and `W6.3`):** All 50 live files matched the repository, `make check` passed on `main` prior to push, and spot-checked non-app paths (a test file, `PROGRESS.md`, a reference screenshot, and `.env.local`) returned `404`.

*External APIs called directly from the browser (no proxy or credentials committed):*
- `https://api.open-meteo.com/v1/forecast`
- `https://air-quality-api.open-meteo.com/v1/air-quality`
- `https://api.waqi.info/feed/{stationId}/?token={token}` and `https://api.waqi.info/feed/geo:{lat};{lng}/?token={token}`

---

## Team & Ownership

| Area | Contributors |
| :--- | :--- |
| **Product, Spec, Architecture, Rules & Device Verification** | `tokinohana` ([@tokinohana](https://github.com/tokinohana/LapCast)) |

**Agentic Workflow & Commit Attribution:** Repository commits include "co-authored by claude" because LapCast doubles as a structured testbed for an agentic workflow powered by Claude Opus 5.6. Within the workflow defined in `PLAN.md` and `AGENTS.md`, Claude plans, writes tests, implements tasks, and logs progress against `make check`, while product scope, rule or limit relaxations, changes to existing test cases, new dependencies or permissions, external publishing, real-device validation, and the Phase 2 gate remain owner-controlled stop points.

---

## Docs & License

- **Current Status:** The Phase 1 webapp is built and deployed, and its design is frozen in `design/reference/` (`W6.3`). Each refresh logs the PM2.5 forecast and the station reading in the browser (`W6.1`), and Settings shows how often the forecast was right compared with "same as this hour yesterday" (`W6.2`). From 30 comparisons on, a PM2.5 forecast that is not right more often than that baseline is left out of the calendar and the next good window; the verdict on the Now screen always uses PM2.5. No real accuracy results exist yet. Still open before the Phase 2 Android gate: `W0.3` (10-morning station check), `F1`–`F7` on the real Redmi, a week of real use, and the decision whether the widget is still wanted.
- **Known Limits:** Outside Europe, Open-Meteo's air forecast grid is coarse (~45 km, 3-hour steps, updated every 12 hours); station bias correction is unproven until 30 comparisons accumulate; the default Ancol station (Menteng) sits ~7 km inland; the webapp has no background refresh; and clearing browser site data removes settings, token, and accuracy history.
- **Data Credits:** Weather and air forecasts by **Open-Meteo** and **CAMS**. Station readings by the **World Air Quality Index Project (WAQI)** and each station's reported agency.
- **Fonts:** **Barlow Condensed** and **IBM Plex Sans**, self-hosted in `web/fonts/` under the SIL Open Font License 1.1.
- **Docs:** [`SPEC.md`](./SPEC.md) · [`RULES.md`](./RULES.md) · [`ARCHITECTURE.md`](./ARCHITECTURE.md) · [`DESIGN.md`](./DESIGN.md) · [`PLAN.md`](./PLAN.md) · [`PROGRESS.md`](./PROGRESS.md) · [`AGENTS.md`](./AGENTS.md)
- **License:** Not yet selected (no `LICENSE` file in the repository yet; tracked as task `O1` in `PLAN.md`).
