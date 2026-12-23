import {
  getEmergencyConfig,
} from "../config/emergencyConfig.js";

import {
  expireEmergencyRequests,
} from "../services/emergencyService.js";

// ==========================================
// INTERNAL JOB STATE
// ==========================================

let timer = null;

let isRunning = false;

// ==========================================
// EXECUTE EXPIRY JOB
// ==========================================

export const runEmergencyExpiryJob = async () => {
  if (isRunning) {
    return 0;
  }

  isRunning = true;

  try {
    const expiredCount =
      await expireEmergencyRequests();

    if (expiredCount > 0) {
      console.log(
        `[Emergency] ${expiredCount} emergency access grant(s) expired`
      );
    }

    return expiredCount;
  } catch (error) {
    console.error(
      "[Emergency] Expiry job failed:",
      error.message
    );

    return 0;
  } finally {
    isRunning = false;
  }
};

// ==========================================
// START JOB
// ==========================================

export const startEmergencyExpiryJob = () => {
  if (timer) {
    return;
  }

  const {
    durationHours,
    expiryIntervalMs,
    expiryIntervalSeconds,
  } = getEmergencyConfig();

  // Process expired grants on server startup

  void runEmergencyExpiryJob();

  timer = setInterval(() => {
    void runEmergencyExpiryJob();
  }, expiryIntervalMs);

  timer.unref();

  console.log(
    "[Emergency] Emergency expiry job started"
  );

  console.log(
    `[Emergency] Access duration: ${durationHours} hour(s)`
  );

  console.log(
    `[Emergency] Expiry check interval: ${expiryIntervalSeconds} second(s)`
  );
};

// ==========================================
// STOP JOB
// ==========================================

export const stopEmergencyExpiryJob = () => {
  if (!timer) {
    return;
  }

  clearInterval(timer);

  timer = null;

  console.log(
    "[Emergency] Emergency expiry job stopped"
  );
};