function conclusionOf({ count, needed, leavesOutPm25 }) {
  if (count === 0) {
    return "Open LapCast once a day at about the same time. Each reading is then compared with the PM2.5 forecast from about a day earlier.";
  }
  if (count < needed) return `Too early to judge. That takes ${needed} comparisons.`;
  return leavesOutPm25
    ? "The PM2.5 forecast is not right more often than yesterday's reading, so the calendar leaves it out."
    : "The PM2.5 forecast is right more often than yesterday's reading, so the calendar uses it.";
}

export function accuracyView(summary) {
  const { count, needed, forecastRight, baselineRight, likelyGood, likelyGoodSkipped } = summary;
  const rows = [
    { name: "PM2.5 forecast was right", value: `${forecastRight} of ${count}` },
    { name: "Same as this hour yesterday was right", value: `${baselineRight} of ${count}` },
    {
      name: "Likely good hours that turned out Skip",
      value: `${likelyGoodSkipped} of ${likelyGood}`,
    },
  ];
  return {
    progress: count < needed ? `${count} of ${needed} comparisons` : `${count} comparisons`,
    rows: count === 0 ? [] : rows,
    conclusion: conclusionOf(summary),
  };
}
