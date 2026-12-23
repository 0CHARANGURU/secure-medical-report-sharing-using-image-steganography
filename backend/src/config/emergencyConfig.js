const readInteger = (name, fallback, min, max) => {
  const raw = process.env[name] ?? String(fallback);

  if (!/^\d+$/.test(raw)) {
    throw new Error(`${name} must be an integer`);
  }

  const value = Number(raw);

  if (
    !Number.isSafeInteger(value) ||
    value < min ||
    value > max
  ) {
    throw new Error(
      `${name} must be between ${min} and ${max}`
    );
  }

  return value;
};

export const getEmergencyConfig = () => {
  const durationHours = readInteger(
    "EMERGENCY_ACCESS_DURATION_HOURS",
    24,
    1,
    24
  );

  const expiryIntervalSeconds = readInteger(
    "EMERGENCY_ACCESS_EXPIRY_INTERVAL_SECONDS",
    60,
    10,
    300
  );

  return {
    durationHours,
    durationMs: durationHours * 60 * 60 * 1000,

    expiryIntervalSeconds,
    expiryIntervalMs: expiryIntervalSeconds * 1000,
  };
};