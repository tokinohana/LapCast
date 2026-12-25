# Google Stitch prompts

Use these with `DESIGN.md`. The mockups are a reference for W4 and W5, not code to copy: Stitch may add web fonts, scripts or shadows that this project does not allow.

## How to use

1. Open [Stitch](https://stitch.withgoogle.com) and start a project for mobile screens.
2. Import `DESIGN.md` as the project's design system. If you cannot find an import option, paste the file's contents as the first message.
3. Send the prompts below one at a time, in order. Each one makes one screen or one set of variations.
4. Fix one thing per message, for example "On the Now screen, make the reason text 16px". Broad requests tend to change parts you liked.
5. Check each result against the list at the end.

All values are made up but follow `RULES.md`. Do not paste your token or real coordinates into Stitch.

## 1. Now screen, GO

```text
Design the "Now" screen of LapCast, a mobile web app that tells a runner whether conditions suit a run right now. 360px wide, light theme. Follow the project's design system exactly.

From top to bottom:

1. A solid deep teal verdict panel, left aligned. It holds: a tick-in-circle icon, the very large word "GO", then "Start by 06:00", then "No factor over its limit", then in small text "Menteng, 7 km" and "Updated 05:40".
2. A full-width blue button with a refresh icon and the word "Refresh".
3. A plain list titled "This run, 05:40 to 06:40". Rows are separated by thin lines, not cards. Each row has an icon, a name with a small label below it, a value, and a verdict icon with its word:
   - PM2.5, "Measured, Menteng", 28.4 µg/m³, GO
   - Feels like, "Estimate", 29 °C, GO
   - Rain, "Estimate", 0 mm, GO
4. One line titled "Next good window": "Today 06:00 to 07:00" with a pale teal "Likely good" label.
5. A bottom navigation bar with Now (selected), Calendar and Settings.

The verdict panel is the only large coloured block. The panel and the Refresh button must fit on the first screen without scrolling. Flat: no shadows, gradients, photos, gauges, scores, greetings or extra sections.
```

## 2. Now screen, other verdicts

```text
Make three variations of the Now screen. Keep the layout, spacing and text sizes identical. Change only the following.

A. CAUTION: amber panel with dark text, exclamation-in-triangle icon. "Start by 07:40". Reason: "PM2.5 41.2 µg/m³, caution from 35.5". The PM2.5 row shows 41.2 µg/m³ and CAUTION, in bold.

B. SKIP: brick red panel with white text, cross-in-octagon icon. No "Start by" line, and no empty gap where it was. Reason: "Rain 8.2 mm, skip from 7.6". The Rain row moves to the top of the list, in bold, with 8.2 mm and SKIP. Next good window: "Tomorrow 05:00 to 06:00", "Likely good".

C. NO DATA: slate panel with white text, question-mark-in-dashed-circle icon. No "Start by" line. Reason: "Weather forecast missing". The Feels like and Rain rows say "No data" instead of a number. The PM2.5 row is unchanged. Next good window says "No data".
```

## 3. Now screen, problem states

```text
Make three more variations of the Now screen with the same layout.

A. Expired: the panel is not a verdict colour. It uses the plain surface colour with a thin outline. Large text: "Expired, refresh". Below it: "Updated 05:40". Do not show the old verdict anywhere. The Refresh button stays directly below.

B. Refresh failed: the GO screen stays exactly as it was, including "Start by 06:00" and "Updated 05:40". Add an alert icon and the text "Refresh failed" directly under the Refresh button.

C. No nearby station: CAUTION panel. "Start by 06:00". Reason: "No nearby station". Instead of the station name, show "Estimate, no nearby station". The PM2.5 row's label says "Estimate", not "Measured".
```

## 4. Calendar

```text
Design the "Calendar" screen of LapCast. 360px wide, light theme, same design system and bottom navigation, with Calendar selected.

Title: "Best times to run". Below it is a compact grid. Days are columns, hours are rows. All five days fit at 360px with no sideways scrolling. The hour column is about 40px wide.

Above the day names, a small label "Estimate" spans the first two columns, and "Low confidence" spans the last three.
Columns: Thu 24, Fri 25, Sat 26, Sun 27, Mon 28.

Rows (an asterisk marks the best window of that day):
05:00 | Likely good | Likely good* | Likely good | Maybe* | Maybe*
06:00 | Likely good* | Likely good | Maybe | Maybe | Maybe
07:00 | Skip | Likely good | Maybe | Skip | Maybe
(a small gap)
16:00 | Skip | Maybe | Likely good* | Maybe | No data
17:00 | Skip | Maybe | Likely good | Skip | No data
18:00 | Maybe | Maybe | Likely good | Skip | No data

Each cell is 48px high with a small icon above its word. Use pale tints only: pale teal for Likely good, pale amber for Maybe, pale red for Skip, pale grey with a dashed outline for No data. Text may wrap to two lines and is at least 12px. The best window has a 2px dark outline. Do not print the asterisks.

Below the grid: a text button "Show all hours", then the note "Outlined: best window of the day", then in small text "Forecast: Open-Meteo and CAMS. Station: World Air Quality Index Project, Nafas."

Never write "GO" on this screen. No solid verdict colours.
```

## 5. Factor details

```text
Show the Calendar screen with the Thu 24, 07:00 cell tapped. The page behind is dimmed. A bottom sheet contains:

Title: "Thu 24, 07:00 to 08:00", a close button, and a pale red "Skip" label.
Subtitle: "Estimate".

A plain list with thin dividers. Each row has an icon, a name, a value, and a verdict icon with its word:
- Thunderstorm, None, Likely good
- PM2.5, 30.1 µg/m³, Likely good
- Ozone, 62 µg/m³, Likely good
- Feels like, 29 °C, Likely good
- Rain, 8.2 mm, Skip (bold: this is the reason)
- Wind gusts, 22 km/h, Likely good
- Chance of rain, 86 %, Maybe
- UV index, No data, No data

No charts, gauges or total score.
```

## 6. Settings

```text
Design the "Settings" screen of LapCast. 360px wide, light theme, same design system and bottom navigation, with Settings selected. One scrolling page with section headings and dividers, not a stack of cards. Labels sit above fields.

- Running times: two ranges, "05:00 to 08:00" and "16:00 to 19:00", and "Run length", 60 minutes.
- Profile: radio buttons "Standard" (selected) and "Sensitive". Helper text: "Sensitive uses stricter air limits."
- PM2.5 limits: "Caution from" 40.0 µg/m³ and "Skip from" 55.5 µg/m³. Under the first field, a one-line warning with an icon: "Looser than the default of 35.5."
- Air station: "WAQI token", hidden characters with a Show button. Helper text: "Stored only in this browser." Then "Preferred stations", an ordered list with one entry, "Menteng, A521365", and an "Add station" button.
- Manual place: Name, Latitude, Longitude, all empty. Helper text: "Used when location is denied."
- Forecast accuracy: "12 of 30 comparisons so far".
- A link row: "Widget preview".
- Small credits: "Open-Meteo, CAMS, World Air Quality Index Project, Nafas."
```

## 7. Widget preview

```text
Design a "Widget preview" page for LapCast, showing Android home screen widgets as flat blocks on a neutral background. Show four verdicts, each in two sizes: wide (about 328 by 156px) and small (about 156 by 156px).

Each widget is one solid verdict colour with 24px corners.

Wide widget: the verdict icon and word, the start-by time and the reason on the left. On the right, three short lines: PM2.5, feels like, rain. At the bottom, the next window, "Menteng, 7 km", "Updated 05:40", and a refresh icon with a 48px tap area.
Small widget: only the verdict icon and word, the start-by time and the reason.

Content:
- GO, "Start by 06:00", "No factor over its limit", "Next: today 06:00"
- CAUTION, "Start by 07:40", "PM2.5 41.2 µg/m³", "Next: today 06:00"
- SKIP, no start-by line, "Rain 8.2 mm", "Next: tomorrow 05:00"
- NO DATA, no start-by line, "Weather forecast missing", "Next: no data"

Use only rows, columns, solid colours, rounded corners, system font text and simple one-colour icons. No shadows, gradients, transparency, charts or overlapping elements.
```

The sizes in this prompt were placeholders. The real ones, measured on the Redmi, are in `design/tokens.json`: 346x176 and 156x176.

## 8. Dark theme and desktop

```text
Make dark theme versions of the Now screen (GO, CAUTION, SKIP, NO DATA), the Calendar, the factor details sheet, Settings and the Widget preview. Use the design system's dark colours. Change colours only: layout, wording and sizes stay identical.
```

```text
Make a desktop version of the Now screen (GO), 1280px wide, light theme. Navigation moves to a top bar. Content is centred and at most 960px wide. The verdict panel and Refresh button are on the left. The factor list and next good window are on the right. Add no new content.
```

## Check each result

- [ ] The verdict, reason and Refresh button fit on the first 360px-wide screen.
- [ ] Every verdict has a word and an icon, and still reads in greyscale.
- [ ] No "GO" and no solid verdict colours in the calendar.
- [ ] SKIP and NO DATA have no "Start by" line.
- [ ] Missing values say "No data".
- [ ] Forecast values say "Estimate", and only the station reading says "Measured".
- [ ] No shadows, gradients, scores, gauges, photos or invented features.
- [ ] No "safe", greetings or relative times such as "5 min ago".

Save the versions you like as images in `design/mockups/`. Keep `design/reference/` empty: it is for the approved webapp screenshots from W6.3.
