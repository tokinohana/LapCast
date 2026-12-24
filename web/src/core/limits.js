const NEVER = null;

const WEATHER_LIMITS = {
  apparentTemp: { caution: 32, skip: 39 },
  rainMm: { caution: 0.5, skip: 7.6 },
  gustKmh: { caution: 40, skip: 60 },
  rainProb: { caution: 80, skip: NEVER },
  uv: { caution: 8, skip: NEVER },
};

export const LIMITS_BY_PROFILE = {
  standard: {
    pm25: { caution: 35.5, skip: 55.5 },
    ozone: { caution: 139, skip: 169 },
    ...WEATHER_LIMITS,
  },
  sensitive: {
    pm25: { caution: 9.1, skip: 35.5 },
    ozone: { caution: 108, skip: 139 },
    ...WEATHER_LIMITS,
  },
};

export function limitsFor(profile) {
  if (!Object.hasOwn(LIMITS_BY_PROFILE, profile)) throw new Error(`Unknown profile: ${profile}`);
  return LIMITS_BY_PROFILE[profile];
}

export function limitsWith({ profile, pm25Limits }) {
  const limits = limitsFor(profile);
  return pm25Limits ? { ...limits, pm25: pm25Limits } : limits;
}
