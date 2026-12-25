import { HOUR } from "./hours.js";
import { toMinutes } from "./time.js";
import { withoutPm25 } from "./verdict.js";

const hourOf = (time) => Math.floor(toMinutes(time) / HOUR);

export const isMeasuredHour = ({ fetchedAt, now }, start) =>
  now.station !== null && hourOf(start) === hourOf(fetchedAt);

export const usesPm25 = (snapshot, start) =>
  !snapshot.leavesOutPm25 || isMeasuredHour(snapshot, start);

// The hours as the calendar judges them (RULES.md section 10).
export const calendarHours = (snapshot) =>
  snapshot.hours.map((hour) => (usesPm25(snapshot, hour.start) ? hour : withoutPm25(hour)));
