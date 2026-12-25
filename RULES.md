# Decision rules

This file is the source of truth for verdicts. `test-vectors.json` holds the matching test cases. Change both together.

The rules are the same in the webapp and the Android widget. Both must pass the same test cases.

## 1. Limits

A value at or above a limit triggers it. Truncate PM2.5 to one decimal place first.

| Factor | Unit | Standard: CAUTION | Standard: SKIP | Sensitive: CAUTION | Sensitive: SKIP |
|---|---|---|---|---|---|
| PM2.5 | µg/m³ | 35.5 | 55.5 | 9.1 | 35.5 |
| Ozone | µg/m³ | 139 | 169 | 108 | 139 |
| Apparent temperature | °C | 32 | 39 | 32 | 39 |
| Rain | mm in the hour | 0.5 | 7.6 | 0.5 | 7.6 |
| Rain probability | % | 80 | never | 80 | never |
| Wind gusts | km/h | 40 | 60 | 40 | 60 |
| UV index | index | 8 | never | 8 | never |

Thunderstorm (weather codes 95, 96, 97, 99): **SKIP** in that hour, **CAUTION** in the hour before and after.

### Where these come from
- **PM2.5:** US EPA 2024 category edges. Official AQI uses longer averages, so applying the edges to a single hour is our simplification.
- **Ozone:** EPA 8-hour category edges (55, 71, 86 ppb) converted at 25 °C. Same simplification.
- **Heat:** close to the US National Weather Service heat index bands. Open-Meteo's apparent temperature uses a different formula, so this is approximate.
- **Rain, gusts, UV, probability:** our own practical defaults. Adjust them after real use. Rain probability was raised from 60 to 80 on 24 December 2026, because Jakarta's wet season passes 60 for most of the day.

## 2. Do not use `us_aqi` for hourly decisions

Open-Meteo's `us_aqi` averages particulates over the previous 24 hours. That smooths away the morning and evening differences this app exists to find. Use raw hourly `pm2_5`.

## 3. Verdict for one hour

1. Evaluate every factor that has data.
2. If any factor is SKIP, the hour is **SKIP**, even when other data is missing.
3. Otherwise, if PM2.5, apparent temperature, rain or weather code is missing, the hour is **NO DATA**.
4. Otherwise the worst factor sets the verdict.
5. The reason is the factor with the worst verdict. Break ties in this order: thunderstorm, PM2.5, ozone, heat, rain, gusts, rain probability, UV.
6. Missing ozone, gusts, UV or rain probability does not block a verdict, but must be listed in the details.

## 4. Station reading

Valid only if all are true: PM2.5 is present, distance is 10 km or less, age is 2 hours or less.

A reading dated more than 10 minutes in the future is not valid: its clock is wrong, so its age is unknown. The same goes for a reading time without a time zone.

### Choosing the station
1. Try the user's saved station IDs in order. The first valid one wins.
2. If none is valid, try WAQI's nearest station.
3. If that is not valid either, there is no valid station.

Do not rely on "nearest" alone: the nearest station may be offline. Starting list for Ancol, checked 24 December 2026:

| Order | Station | WAQI ID | Distance | State |
|---|---|---|---|---|
| 1 | The Pakubuwono Menteng (Nafas) | A521365 | about 7 km | Live, updates hourly |

Do not add KBN Marunda (A531679). It is about 10-12 km away, and its readings are so smooth that they look like a long average, not hourly values.

### Converting the reading
WAQI reports PM2.5 as an AQI number, not µg/m³. Convert it back by linear interpolation:

| AQI | µg/m³ |
|---|---|
| 0-50 | 0.0-9.0 |
| 51-100 | 9.1-35.4 |
| 101-150 | 35.5-55.4 |
| 151-200 | 55.5-125.4 |
| 201-300 | 125.5-225.4 |
| 301-500 | 225.5-325.4 |

An AQI above 500 is treated as 500 (325.4 µg/m³).

**Unverified:** WAQI may still use the older 2012 edges. The 35.5 and 55.5 edges are the same in both versions, so Standard verdicts are unaffected. The Sensitive 9.1 edge could be.

## 5. Correcting the forecast

If the station is valid and the model's PM2.5 for the current hour is at least 5:

    ratio     = clamp(station / model_now, 0.5, 3.0)
    factor(h) = 1 + (ratio - 1) * 0.5 ^ (h / 12)
    pm25(h)   = model(h) * factor(h)

`h` is whole hours from the current hour, so the current hour is 0. The correction halves every 12 hours. Without a valid station, use the model unchanged.

## 6. NOW verdict

1. Take every hour touched by the run, from now to now plus run length. A 60-minute run at 05:40 touches 05:00 and 06:00. A run that ends exactly at 07:00 does not touch 07:00.
2. Use the station PM2.5 for the current hour if valid. Use corrected forecast values for later hours.
3. The verdict is the worst hour, with that hour's reason. If hours tie, use the earliest. For this step NO DATA is worse than CAUTION, and SKIP is worst of all.
4. **No valid station: GO becomes CAUTION**, reason "No nearby station".
5. Forecast fetched more than 12 hours ago: NO DATA.
6. **Latest start.** GO and CAUTION are shown with "Start by HH:MM", the earlier of:
   - refresh time plus 2 hours
   - the start of the first later hour that is worse than the shown verdict, **minus the run length**

   "Worse" uses the order in rule 3, and an hour with no forecast counts as NO DATA. After the start-by time the verdict is expired.

   SKIP expires at refresh time plus 2 hours and has no "Start by" text. NO DATA has no expiry.

   A verdict is also expired if the limits, run length or allowed hours in Settings have changed since the refresh, or if the clock reads more than 10 minutes before the refresh time. Both make the shown answer untrustworthy.

**Example.** Refresh at 05:40, 60-minute run, heavy rain from 07:00. The verdict is "GO, start by 06:00". Showing "until 07:00" would be wrong: a run started at 06:30 would still be going when the rain arrives.

**Why compare with the shown verdict:** it answers one question, "if I start later, does this verdict still hold?" No hour inside the run can be worse than the shown verdict, so no special case is needed.

## 7. Best windows

1. Candidates start on the hour, fit fully inside an allowed range, and last the run length rounded up to whole hours. A window that has already started is not a candidate.
2. A window's verdict is its worst hour, in the order of section 6 rule 3. An hour with no forecast counts as NO DATA.
3. Rank by verdict, then lowest mean penalty, then earliest start.

        penalty = pm25 / pm25_skip_limit
                + max(0, apparent_temp - 24) / 15
                + rain / 7.6

4. Show the best window per day. Only GO and CAUTION windows can be shown. If there is none:
   - every window is SKIP: show "No good window"
   - any window is NO DATA: show "No data", because a good window may be hidden behind the gap
   - no candidates are left: show no window for that day
5. The penalty only ranks windows. It never changes a verdict and is never shown.
6. The next good window is the earliest best-of-day window that is GO. If no day has one, it is the earliest that is CAUTION. Windows that have started since the refresh do not count.
7. The calendar and the next good window are expired when the forecast was fetched more than 12 hours ago, when the settings changed since the refresh, or when the clock reads more than 10 minutes before the refresh time. The calendar then shows "Expired, refresh", and the next good window shows "No data".

## 8. Time handling

- Request `timezone=auto` and use the returned zone, not the phone's.
- Open-Meteo reports `precipitation`, `precipitation_probability`, `wind_gusts_10m`, `weather_code` and `uv_index` for the **preceding** hour. The 06:00-07:00 slot therefore uses the 07:00 value for those five.
- `weather_code` covers the preceding hour only for rain and storms. Cloud and fog codes describe the moment itself, but they never affect a verdict, so the whole field is shifted.
- `apparent_temperature`, `pm2_5` and `ozone` describe the moment itself. The 06:00-07:00 slot uses their 06:00 value.
- Checked against Open-Meteo's docs on 24 December 2026 (task W0.2).

## 9. Accuracy log

Only the webapp keeps this log (`SPEC.md` F5). It never changes a verdict by itself.

1. Every successful refresh saves the PM2.5 forecast and the forecast verdict shown for each hour that a reading could be compared with, and the station reading if it is valid (section 4).
2. A reading is compared with the forecast for the hour in which it was **measured**, not the hour of the refresh. The two can differ, because a reading may be 2 hours old.
3. The forecast must have been made 18 to 30 hours before the reading was measured, for a place within 10 km of the current one. If several qualify, the one closest to 24 hours is used, and of two equally close the older.
4. The baseline is a reading from the **same station**, measured 23 to 25 hours earlier. If several qualify, the one closest to 24 hours is used.
5. Without both a forecast and a baseline there is no comparison.
6. Each station and hour counts once, however often the app is refreshed.
7. A comparison keeps the PM2.5 values, not their bands, so it can be judged again if the limits change.
8. Forecasts and readings are dropped once they are too old to be used. The newest 1,000 comparisons are kept.
9. **Bands.** The forecast, the baseline and the reading are each judged by PM2.5 alone, against the user's current limits (section 1). A forecast or baseline is right when its band equals the band of the reading.
10. A "Likely good" hour is a comparison whose saved forecast verdict is GO. It turned out SKIP when the reading's band is SKIP. Only PM2.5 can be checked afterwards, so a storm or rain does not count here.
11. From 30 comparisons on, the forecast must have been right **more often** than the baseline. Equal is not enough. If it was not, section 10 applies. This is worked out again at every refresh, so PM2.5 returns if the forecast improves.

## 10. Calendar without PM2.5

Applies only while section 9 rule 11 says so.

1. The PM2.5 forecast is left out of the calendar hours, the best windows and the next good window. The verdict of an hour comes from the other factors, so missing PM2.5 no longer makes it NO DATA.
2. All other factors stay, including ozone: the check says nothing about them.
3. The penalty in section 7 loses its PM2.5 part.
4. The current hour keeps its PM2.5 if a valid station measured it. That is not a forecast.
5. The NOW verdict does not change. It still uses PM2.5 for every hour of the run.
6. The calendar and the next good window must say that PM2.5 is left out.
