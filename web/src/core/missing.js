// NaN compares as below every limit, so it must count as missing or it would look like GO.
export const isMissing = (value) => !Number.isFinite(value);
