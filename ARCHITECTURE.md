# Architecture

## 1. Stack

### Phase 1: webapp

| Part | Choice | Why |
|---|---|---|
| Language | Plain JavaScript modules, HTML and CSS | No framework or build step for a few screens |
| Tests | Node's built-in test runner | No test dependency |
| Format and lint | Biome | One development tool. Nothing ships to the browser |
| Network | `fetch` | A few GET requests do not need more |
| Storage | `localStorage` | One snapshot, settings, and a small accuracy log |
| Location | Browser geolocation, low accuracy | Needs HTTPS |
| Hosting | Vercel, static files from `web/` only | Free HTTPS, no server to maintain. `web/vercel.json` sets the headers; `web/test/` is not served. A push to `main` on GitHub goes live, so run `make check` first |

### Phase 2: Android

| Part | Choice | Why |
|---|---|---|
| Language | Kotlin | Android's main language, and readable if you know Python |
| Widget | Jetpack Glance 1.2.0 | Current stable release (August 2026), Compose-style code |
| App screens | Jetpack Compose | Same style as the widget |
| Network | OkHttp and kotlinx.serialization | A few GET requests do not need more |
| Storage | DataStore | No database needed |
| Background | WorkManager | Best-effort hourly refresh |
| Location | Android `LocationManager` | No Google Play Services dependency |

Use the latest stable version of everything else, pinned in `gradle/libs.versions.toml` during A1. Recheck the Glance version then. `minSdk` 26.

Deliberately left out: a backend, web frameworks, dependency injection frameworks, Room, analytics.

## 2. Repository layout

    test-vectors.json      Shared. Both cores must pass it.
    fixtures/              Shared. Saved API responses.
    DESIGN.md              Design system, from the design draft (PLAN.md section D)
    design/
      tokens.json          Source of truth for colours, sizes and verdict words
      icons/               SVG, one per verdict and factor
      mockups/             Stitch mockups, one folder per screen. To look at, not to copy
      reference/           Approved screenshots, made in W6.3
    scripts/               Generates tokens.css, words.js and icons.js from design/
    web/
      *.html               One page per screen: index (Now), calendar, settings, widget-preview
      fonts/               Barlow Condensed and IBM Plex Sans, with their licences
      sw.js                Saves the app files for offline use. A test checks its file list
      src/core/            Rules, windows, correction, API parsing. Pure functions.
      src/                 Screens, location, network, storage
      test/
    android/               Created in phase 2
      :core                Kotlin port of web/src/core/. No Android imports.
      :app                 Widget, screens, location, network, storage

Dependencies point towards the core, never away from it. All decisions live in the core, so they can be tested in seconds without a browser or phone.

### Keeping two cores the same
The rules exist twice, in JavaScript and Kotlin. `test-vectors.json` is what stops them drifting apart. Any rule change goes in this order: `RULES.md`, `test-vectors.json`, JavaScript, Kotlin.

The Android app does not call the webapp. It fetches from the same APIs itself, so it keeps working if the site is down.

## 3. Refresh flow

### Webapp
    Page opens, returns to view, or refresh is tapped
      -> show the saved snapshot at once
      -> get approximate location (5 s limit, else last saved;
         10 s on the first run, when nothing is saved yet)
      -> fetch in parallel: weather, air forecast, station
      -> core computes NOW verdict and windows
      -> save snapshot, add to the accuracy log, redraw

Opening or returning skips the fetch if the snapshot is under 10 minutes old. A tap always fetches.

While visible, the page compares the time with the expiry every minute and when it returns to view.

### Android
    Tap refresh on widget
      -> RefreshActivity opens (small, translucent, spinner)
      -> same steps as the webapp
      -> save snapshot, redraw widget, close

**Why an activity:** Android treats location requests started directly from a widget as background access, which needs the "Allow all the time" permission. A visible activity needs only "While using the app". It also keeps the work in the foreground, where Xiaomi is less likely to kill it.

The hourly background job never asks for location. It reuses the last saved one.

## 4. Data types in the core

Written as Kotlin. The webapp uses plain objects with the same field names.

    enum Verdict { GO, CAUTION, SKIP, NO_DATA }

    HourConditions(start, pm25?, ozone?, apparentTemp?, rainMm?, rainProb?,
                   weatherCode?, gustKmh?, uv?)
    StationReading(name, distanceKm, measuredAt, pm25)
    FactorResult(factor, value?, verdict)
    HourVerdict(start, verdict, reason, factors)
    NowVerdict(verdict, reason, validUntil?, station?)
    Window(start, end, verdict, penalty)
    Snapshot(fetchedAt, place, now, hours, windows, leavesOutPm25)

Webapp only, for the accuracy check (`RULES.md` section 9):

    AccuracyLog(forecasts, readings, comparisons)
    Comparison(station, measuredAt, actual, forecast, forecastVerdict, baseline)

`leavesOutPm25` is true while the calendar runs without the PM2.5 forecast (`RULES.md` section 10). `hours` always keep their PM2.5: the NOW verdict and the log need it.

Pass the current time in as a parameter. Never read the clock inside the core.

## 5. Design handoff

The webapp owns the design. Android copies it.

1. **Tokens.** `design/tokens.json` holds colours (light and dark), text sizes, spacing, corner sizes and verdict words. A small script generates `web/src/tokens.css`, and later `Tokens.kt`. `make check` fails if a generated file is out of date.
2. **Widget preview.** The widget is designed as a page in the webapp, at real size, before any Kotlin exists. One CSS pixel stands for one Android dp.
3. **Reference.** Approved screenshots in `design/reference/` are what the Android version is compared against.

### What the widget preview may use
Glance cannot draw everything CSS can. The preview is limited to:

- rows, columns and stacked boxes with fixed or filling sizes
- solid background colours and rounded corners
- text in the system font, with size, weight and colour
- icons as simple images
- whole areas as tap targets

Not allowed in the preview: custom fonts, gradients, shadows, blur, animation, hover, overlapping text, or charts.

The other screens may use more, but every such effect must be recreated in Compose later. Custom fonts are allowed there: the webapp uses the two in `web/fonts/`, and the Android app screens can bundle the same families. The widget cannot.

## 6. APIs

### Weather
    GET https://api.open-meteo.com/v1/forecast
      ?latitude=..&longitude=..&timezone=auto&forecast_days=6
      &hourly=apparent_temperature,precipitation,precipitation_probability,
              weather_code,wind_gusts_10m,uv_index
      &daily=sunrise,sunset

### Air forecast
    GET https://air-quality-api.open-meteo.com/v1/air-quality
      ?latitude=..&longitude=..&timezone=auto&forecast_days=6
      &hourly=pm2_5,ozone

Six days are requested so that five full days are available after today's passed hours. The air model covers about 5 days, so trailing nulls are expected and become NO DATA.

### Station by ID (try first)
    GET https://api.waqi.info/feed/{stationId}/?token={token}

### Nearest station (fallback)
    GET https://api.waqi.info/feed/geo:{lat};{lng}/?token={token}

Fields, confirmed against a real response in W0.2: `status`, `data.city.name`, `data.city.geo` (latitude, longitude), `data.iaqi.pm25.v` (an AQI number), `data.time.iso` (seen in both UTC and local offsets, so always parse the offset), `data.attributions`. Check `status` as well as the HTTP code: errors can arrive as HTTP 200 with `status: "error"` and a text message in `data`.

Confirmed in W0.1: all three APIs accept requests from a browser page on another domain (CORS).

## 7. Failure handling

| Failure | Result | Web | Android |
|---|---|---|---|
| No internet, or neither forecast can be read | Keep the old snapshot and its expiry, show "Refresh failed" | yes | yes |
| WAQI fails, no token, or station too far | Use the model, cap at CAUTION | yes | yes |
| Air forecast fails, station valid | NO DATA if the run reaches past the current hour | yes | yes |
| Weather fails | NO DATA | yes | yes |
| Location denied | Ask for a manual place: name, latitude, longitude | yes | yes |
| Location times out | Use last saved location and show its name | yes | yes |
| Storage empty, cleared or unavailable | Start as a first run, no crash | yes | yes |

## 8. Privacy and security

Both phases:
- Round coordinates to 2 decimals (about 1 km) before sending.
- WAQI requires the token in the URL, so never log full URLs.

Webapp:
- The user types their own WAQI token into Settings. It is never in the code, the repository or the deployed files, because anything shipped to a browser is public.
- The token sits in `localStorage`, which any script on the same domain can read. So: no third-party scripts, and do not share a domain with other projects. `username.github.io` is one domain for all of that user's project pages.
- The service worker caches app files only, never API requests or responses. It tries the network first, so a new version is not hidden by an old cache.
- Fonts are served from `web/fonts/`, never from a font service. Browsers may keep them for a year (`web/vercel.json`), so give a changed font file a new name.
- Ask search engines not to index the page.

Android:
- Permissions: `INTERNET`, `ACCESS_COARSE_LOCATION`. Nothing else without a decision recorded here.
- Exclude the token from Android backup.

## 9. Xiaomi setup, for the README (phase 2)

1. App info: turn on Background autostart.
2. App info, Battery saver: No restrictions.

Both only improve automatic refresh. Manual refresh must work without them.
