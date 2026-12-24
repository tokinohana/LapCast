import { HOUR, hourLookup, hourStartsBetween, isWorse } from "./hours.js";
import { toMinutes } from "./time.js";

// Each factor at its worst hour of the run. Ties go to the earliest hour (RULES.md section 6),
// so a measured value is not replaced by an estimate with the same verdict.
export function runFactors({ hours, fetchedAt, basis }) {
  const runStart = toMinutes(fetchedAt);
  const currentHour = Math.floor(runStart / HOUR) * HOUR;
  const touched = hourStartsBetween(currentHour, runStart + basis.runMinutes)
    .map(hourLookup(hours))
    .filter(({ factors }) => factors);

  return (touched[0]?.factors ?? []).map(({ factor }) =>
    touched
      .map((hour) => ({
        ...hour.factors.find((result) => result.factor === factor),
        isCurrentHour: toMinutes(hour.start) === currentHour,
      }))
      .reduce((worst, result) => (isWorse(result, worst) ? result : worst)),
  );
}
