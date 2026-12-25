---
version: alpha
name: LapCast
description: A running-conditions app that answers "can I run now?" in one word, with the reason.
colors:
  primary: "#1B4F8F"
  light:
    background: "#F1F4F6"
    surface: "#FFFFFF"
    on-surface: "#13212C"
    on-surface-muted: "#4B5A66"
    outline: "#7A8894"
    divider: "#D5DDE2"
    action: "#1B4F8F"
    on-action: "#FFFFFF"
    go: "#0B6657"
    on-go: "#FFFFFF"
    caution: "#F2B632"
    on-caution: "#2B1D00"
    skip: "#A82A22"
    on-skip: "#FFFFFF"
    no-data: "#53616D"
    on-no-data: "#FFFFFF"
    go-tint: "#D3ECE5"
    on-go-tint: "#07493E"
    caution-tint: "#FBE8BC"
    on-caution-tint: "#5C3D00"
    skip-tint: "#F8D9D5"
    on-skip-tint: "#84190F"
    no-data-tint: "#E4E9EC"
    on-no-data-tint: "#44525D"
    scrim: "#000000"
  dark:
    background: "#0D151B"
    surface: "#18232B"
    on-surface: "#E6EDF1"
    on-surface-muted: "#A5B3BD"
    outline: "#73828E"
    divider: "#2C3942"
    action: "#9CC4F5"
    on-action: "#0A2647"
    go: "#0F6354"
    on-go: "#FFFFFF"
    caution: "#D79A1E"
    on-caution: "#221700"
    skip: "#97291F"
    on-skip: "#FFFFFF"
    no-data: "#47545F"
    on-no-data: "#FFFFFF"
    go-tint: "#14372F"
    on-go-tint: "#93DDCA"
    caution-tint: "#3D3011"
    on-caution-tint: "#F3CC76"
    skip-tint: "#47201C"
    on-skip-tint: "#FFB8AF"
    no-data-tint: "#25313A"
    on-no-data-tint: "#ADBAC4"
    scrim: "#000000"
typography:
  verdict:
    fontFamily: Newsreader
    fontStyle: italic
    fontSize: 56px
    fontWeight: 800
    lineHeight: 1
    letterSpacing: 0em
  headline:
    fontFamily: Newsreader
    fontStyle: italic
    fontSize: 24px
    fontWeight: 700
    lineHeight: 1.25
    fontFeature: '"lnum", "tnum"'
  brand:
    fontFamily: Newsreader
    fontStyle: italic
    fontSize: 18px
    fontWeight: 700
    lineHeight: 1.35
  title:
    fontFamily: IBM Plex Sans
    fontSize: 18px
    fontWeight: 700
    lineHeight: 1.35
  value:
    fontFamily: IBM Plex Sans
    fontSize: 18px
    fontWeight: 600
    lineHeight: 1.35
    fontFeature: '"lnum", "tnum"'
  body:
    fontFamily: IBM Plex Sans
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: IBM Plex Sans
    fontSize: 14px
    fontWeight: 500
    lineHeight: 1.4
  cell:
    fontFamily: IBM Plex Sans
    fontSize: 12px
    fontWeight: 600
    lineHeight: 1.2
  widget-verdict-wide:
    fontFamily: Roboto
    fontSize: 32px
    fontWeight: 800
    lineHeight: 1.1
  widget-verdict-small:
    fontFamily: Roboto
    fontSize: 24px
    fontWeight: 800
    lineHeight: 1.1
rounded:
  cell: 6px
  control: 10px
  panel: 16px
  widget: 24px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  touch: 48px
  page-max: 960px
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  sheet-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  sheet-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
components:
  verdict-panel-go:
    backgroundColor: "{colors.light.go}"
    textColor: "{colors.light.on-go}"
    typography: "{typography.verdict}"
    rounded: "{rounded.panel}"
    padding: "{spacing.lg}"
  verdict-panel-caution:
    backgroundColor: "{colors.light.caution}"
    textColor: "{colors.light.on-caution}"
    typography: "{typography.verdict}"
    rounded: "{rounded.panel}"
    padding: "{spacing.lg}"
  verdict-panel-skip:
    backgroundColor: "{colors.light.skip}"
    textColor: "{colors.light.on-skip}"
    typography: "{typography.verdict}"
    rounded: "{rounded.panel}"
    padding: "{spacing.lg}"
  verdict-panel-no-data:
    backgroundColor: "{colors.light.no-data}"
    textColor: "{colors.light.on-no-data}"
    typography: "{typography.verdict}"
    rounded: "{rounded.panel}"
    padding: "{spacing.lg}"
  forecast-cell-likely-good:
    backgroundColor: "{colors.light.go-tint}"
    textColor: "{colors.light.on-go-tint}"
    typography: "{typography.cell}"
    rounded: "{rounded.cell}"
    height: "{spacing.touch}"
  forecast-cell-maybe:
    backgroundColor: "{colors.light.caution-tint}"
    textColor: "{colors.light.on-caution-tint}"
    typography: "{typography.cell}"
    rounded: "{rounded.cell}"
    height: "{spacing.touch}"
  forecast-cell-skip:
    backgroundColor: "{colors.light.skip-tint}"
    textColor: "{colors.light.on-skip-tint}"
    typography: "{typography.cell}"
    rounded: "{rounded.cell}"
    height: "{spacing.touch}"
  forecast-cell-no-data:
    backgroundColor: "{colors.light.no-data-tint}"
    textColor: "{colors.light.on-no-data-tint}"
    typography: "{typography.cell}"
    rounded: "{rounded.cell}"
    height: "{spacing.touch}"
  factor-row:
    backgroundColor: "{colors.light.surface}"
    textColor: "{colors.light.on-surface}"
    typography: "{typography.value}"
    height: 56px
  button-primary:
    backgroundColor: "{colors.light.action}"
    textColor: "{colors.light.on-action}"
    typography: "{typography.title}"
    rounded: "{rounded.control}"
    height: "{spacing.touch}"
  input:
    backgroundColor: "{colors.light.surface}"
    textColor: "{colors.light.on-surface}"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
    height: "{spacing.touch}"
---

# LapCast design system

**Status: approved by the user on 25 December 2026 (W6.3).** The approved screens are in `design/reference/`. The values above were the starting point for `design/tokens.json`, which is now the source of truth. If the two ever differ, `tokens.json` wins.

The prompts for Google Stitch are in `design/stitch-prompts.md`. The rules behind each verdict are in `RULES.md`. Nothing here changes them.

## Overview

**Idea: the race bib.** A bib is a flat printed panel with one thing on it big enough to read from across a street, and small print underneath. LapCast's verdict works the same way. One word fills a solid panel. The reason and the start-by time sit directly below it. Everything else is small print.

The scene: someone in running clothes at 05:40, phone in one hand, still dark outside. They need an answer in two seconds. If they doubt it, they need the reason in five.

The look is plain, firm and calm. It borrows the bib's hierarchy, not its decoration: no safety pins, paper texture, runners or stripes.

Four principles from `SPEC.md` shape every screen:

- The verdict always names its cause.
- Measured and estimated values look different.
- Missing data is visible, and never looks good.
- The app reports conditions. It never says "safe".

## Colors

Neutrals are cool greys. Blue is only for things you can tap. The other four colours are only for verdicts.

| Verdict | Colour | Icon shape |
|---|---|---|
| GO | Deep teal | Tick in a circle |
| CAUTION | Amber with dark text | Exclamation mark in a triangle |
| SKIP | Brick red | Cross in an octagon |
| NO DATA | Slate | Question mark in a dashed circle |

GO is teal rather than pure green, so it stays further from SKIP red for people with red-green colour blindness. Colour is still never the only signal: every verdict has its word and its own icon outline.

**Solid is now, tint is later.** Solid verdict colours appear only on the NOW verdict (the verdict panel and the widgets). Forecasts always use the pale tints. A forecast therefore never looks as certain as the current verdict.

Dark theme is a full palette, not an inversion. Its solid colours are slightly dimmer, because this app is often opened in the dark. The component tokens above use light values. In dark theme, swap `light` for `dark` and keep the same names.

## Typography

Two families, chosen by the user on 25 December 2026, plus the system font for widgets:

- **Newsreader Italic** for the verdict word, headlines and the LapCast wordmark. Nothing else is italic.
- **IBM Plex Sans**, always upright, for everything you read or tap: headings, buttons, values, body text, labels and calendar cells.
- **The system font** for all text in a widget, not only the verdict, because Android's widget toolkit cannot load fonts. `Roboto` in the widget tokens above is a stand-in for it.

The font files are in `web/fonts/` with their licences (Open Font License), and LapCast serves them itself. They hold Latin letters only: any other letter falls back to the system font. Until a font has loaded, the text shows in the fallback font.

- **verdict:** the one big word. Used once per screen, only for the NOW verdict.
- **headline:** the start-by line, and screen titles. Equal-width digits, so clock times sit flat.
- **brand:** the LapCast wordmark in the desktop bar.
- **title:** section headings and buttons.
- **value:** measurements and times, with equal-width digits so columns line up.
- **body:** reasons, explanations and settings.
- **label:** station, update time, units, column headings.
- **cell:** calendar cells only. Nothing is smaller than 12px.

GO, CAUTION, SKIP and NO DATA are written in capitals. Everything else is sentence case. Implement sizes in `rem`, so the phone's font size setting works. At the largest setting, text wraps and panels grow. The verdict and start-by time are never cut off. CAUTION, with its slant, is about 5 times as wide as its font size, so the verdict is capped at a fifth of the panel's inner width.

## Layout

Designed at 360px wide first.

- **Page margin:** 16px. Between sections: 24px. Inside a group: 8px.
- **Order on the Now screen:** verdict panel, factor list, next good window. The verdict, reason, start-by time and refresh button are visible without scrolling.
- **Navigation:** three items, Now, Calendar and Settings. A bottom bar on phones, a top bar from 720px.
- **Desktop:** content stops at 960px. The verdict panel is on the left, and factors and next window are on the right. The calendar uses the full 960px.
- **Touch targets:** at least 48px. Calendar cells are 48px high.

Use space and dividers to group things. The verdict panel is the only large coloured block on a screen. Do not wrap every section in its own card.

## Elevation & Depth

Flat. No shadows, gradients, blur or glass. Depth comes from the page background, the lighter surface colour, and 1px dividers. The factor details sheet separates itself with a dimmed page behind it.

This is also practical: Android's widget toolkit cannot draw those effects, and the widget must match.

## Shapes

Corners get smaller as elements do: widgets 24px, panels 16px, buttons and inputs 10px, calendar cells 6px. No pill shapes.

A dashed outline means missing data. A 2px solid outline in the text colour marks the best window of the day. Neither is used for anything else.

Icons are simple 24px outlines with a 2px stroke and no fill, one per verdict and factor. They must still read at 16px in a calendar cell.

## Motion & Micro-interaction

Very little moves. Buttons respond quickly, and the factor details sheet slides up. While refreshing, the refresh icon turns and the old verdict stays in place. The verdict word itself never animates, counts or pulses. With `prefers-reduced-motion`, everything changes instantly and refreshing shows the word "Refreshing". Widgets have no motion.

## Voice & Content Strategy

Short, factual, and never cheerful about bad air.

| Situation | Words |
|---|---|
| NOW verdicts | GO, CAUTION, SKIP, NO DATA |
| Forecast verdicts | Likely good, Maybe, Skip, No data |
| Latest start (GO and CAUTION only) | Start by 06:00 |
| Reason for GO | No factor over its limit |
| Reason for CAUTION or SKIP | The factor, its value, then its limit: "PM2.5 41.2 µg/m³, caution from 35.5" |
| No valid station | Estimate, no nearby station |
| Station | Menteng, 7 km |
| Time of update | Updated 05:40 |
| Verdict has expired | Expired, refresh |
| Failed refresh | Refresh failed |
| Station too far | The closest station found is Menteng, 14 km away. Only stations within 10 km are used. |
| Token refused | WAQI did not accept your token. Check it in Settings. |
| Every window is SKIP | No good window |
| Days 1-2, days 3-5 | Estimate, Low confidence |
| PM2.5 left out of the calendar | Without PM2.5, or "Estimate, without PM2.5" |

- Always a 24-hour clock time. Never "5 min ago" or "just now".
- A space between number and unit: `28.4 µg/m³`, `29 °C`, `0 mm`.
- Missing values say "No data". Never show 0, a dash or a blank instead.
- Say "Feels like" for apparent temperature.
- Never write "safe", "healthy", "perfect", or advice such as "Enjoy your run!".

## Components

**Verdict panel.** Solid verdict colour, left aligned, in this order: icon, verdict word, start-by line, reason, then station and update time. SKIP and NO DATA have no start-by line, and the space closes up. Text is always the matching `on-` colour at full strength, never faded.

**Expired panel.** Uses the page's surface colour with a 1px outline, never a verdict colour. "Expired, refresh" replaces the verdict, with the original update time below and a full-width Refresh button. The old verdict is not shown.

**Refresh button.** Solid blue with icon and word. After a failure, "Refresh failed" appears beside it, and the old verdict, time and start-by line stay.

**Factor row.** Icon, name, value with unit, then the verdict as icon and word. The label under the name says "Measured, Menteng" or "Estimate". Rows are divided by 1px lines. The factor that caused the verdict comes first and has bold text.

**Next good window.** One line: day, time range and forecast verdict in its tint. Tapping it opens the calendar.

**Calendar grid.** Days are columns, hours are rows. The hour column and day headings stay visible while scrolling. Each cell has an icon and its word, which may wrap to two lines. "Estimate" spans the first two days, and "Low confidence" spans the last three. The best window has the 2px outline. Hours outside the allowed ranges start collapsed behind "Show all hours". Hours that are over say "Past", with no tint. A last row, "Best", names each day's best start time, or says "No good window" or "No data".

**Factor details.** A bottom sheet on phones, a side panel on desktop. Lists all eight factors in the order used by `RULES.md` section 3, with value and verdict. Missing factors stay in the list as "No data". The page behind it is dimmed with `scrim` at half strength.

**Settings fields.** Label above, 1px outline, helper text below. Errors use the SKIP text colour, plus an icon and a sentence saying how to fix it. Profile is a row of joined buttons, strictest first: Sensitive, Standard. The chosen one is filled with the action colour. Underneath it is still a radio group.

**Forecast accuracy.** The last section in Settings, below Save, because nothing in it can be changed. Shows the number of comparisons, then "12 of 30" counts in plain rows. No percentages, charts or verdict colours. One sentence says what it means for the calendar. When PM2.5 is left out, the calendar says so above the grid and links here.

**Widgets.** 4x2 shows verdict, start-by time, reason, PM2.5, feels-like temperature, rain, next window, station, update time and refresh. Refresh is a plain icon in the top right corner, with no border or background of its own; PM2.5, feels-like temperature and rain sit at the bottom right. 2x2 shows only verdict, start-by time and reason. On the Redmi 4x2 measures 346x176dp and 2x2 measures 156x176dp. The whole widget is one solid verdict colour. Use only rows, columns, solid colours, rounded corners, system text and simple icons (`ARCHITECTURE.md` section 5).

**Focus.** Every control shows a 2px outline in the action colour with a 2px gap. Inside a verdict panel, the outline uses the panel's text colour.

## Do's and Don'ts

- Do show the word and icon with every verdict colour.
- Do show what is missing, old or estimated, at the place where the value appears.
- Do check every screen at 360px, at the largest font size, and in dark theme.
- Don't use verdict colours for buttons, links, charts or decoration.
- Don't use a solid verdict colour for a forecast.
- Don't write GO in the calendar.
- Don't combine factors into a score, gauge, ring or percentage. The worst factor decides.
- Don't add weather photos, maps, illustrations, greetings, streaks or running statistics.
- Don't use shadows, gradients or blur.
- Don't add a third font family, use italics for body text, or load fonts from another site.
