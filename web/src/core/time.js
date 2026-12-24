const MS_PER_MINUTE = 60_000;
const HAS_ZONE = /(Z|[+-]\d{2}:?\d{2})$/;

// Local clock times carry no zone. Reading them as UTC keeps the arithmetic
// independent of the zone of the phone or computer running this.
export const toMinutes = (localTime) => Date.parse(`${localTime}Z`) / MS_PER_MINUTE;

export const toLocalTime = (minutes) =>
  new Date(minutes * MS_PER_MINUTE).toISOString().slice(0, "YYYY-MM-DDTHH:MM".length);

export const placeTime = (epochMs, utcOffsetSeconds) =>
  toLocalTime((epochMs + utcOffsetSeconds * 1000) / MS_PER_MINUTE);

export function zonedToEpochMs(zonedTime) {
  if (typeof zonedTime !== "string" || !HAS_ZONE.test(zonedTime)) return null;
  const epochMs = Date.parse(zonedTime);
  return Number.isNaN(epochMs) ? null : epochMs;
}

export function clockToMinutes(clock) {
  const [hours, minutes] = clock.split(":").map(Number);
  return hours * 60 + minutes;
}
