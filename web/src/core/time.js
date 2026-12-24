const MS_PER_MINUTE = 60_000;

// Local clock times carry no zone. Reading them as UTC keeps the arithmetic
// independent of the zone of the phone or computer running this.
export const toMinutes = (localTime) => Date.parse(`${localTime}Z`) / MS_PER_MINUTE;

export const toLocalTime = (minutes) =>
  new Date(minutes * MS_PER_MINUTE).toISOString().slice(0, "YYYY-MM-DDTHH:MM".length);
