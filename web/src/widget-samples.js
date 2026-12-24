const rows = (pm25, apparentTemp, rainMm) => [
  { factor: "pm25", value: pm25 },
  { factor: "apparentTemp", value: apparentTemp },
  { factor: "rainMm", value: rainMm },
];
const SHARED = { station: "Menteng, 7 km", updated: "Updated 05:40" };

// Made-up values that follow RULES.md, one per verdict.
export const WIDGET_SAMPLES = [
  {
    ...SHARED,
    verdict: "GO",
    startBy: "Start by 06:00",
    shortReason: "No factor over its limit",
    rows: rows("28.4 µg/m³", "29 °C", "0 mm"),
    next: { shortText: "today 06:00" },
  },
  {
    ...SHARED,
    verdict: "CAUTION",
    startBy: "Start by 07:40",
    shortReason: "PM2.5 41.2 µg/m³",
    rows: rows("41.2 µg/m³", "29 °C", "0 mm"),
    next: { shortText: "today 06:00" },
  },
  {
    ...SHARED,
    verdict: "SKIP",
    startBy: null,
    shortReason: "Thunderstorm during this run",
    rows: rows("28.4 µg/m³", "29 °C", "8.2 mm"),
    next: { shortText: "tomorrow 05:00" },
  },
  {
    ...SHARED,
    verdict: "NO_DATA",
    station: "Estimate, no nearby station",
    startBy: null,
    shortReason: "Weather forecast missing",
    rows: rows("28.4 µg/m³", "No data", "No data"),
    next: { shortText: "no data" },
  },
];
