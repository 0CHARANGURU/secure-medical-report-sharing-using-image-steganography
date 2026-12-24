
import app from "./app.js";
import connectDB from "./config/db.js";
import { env } from "./config/env.js";

// Existing models
import DoctorPatient from "./models/DoctorPatient.js";
import MedicalReport from "./models/MedicalReport.js";
import ReportRequest from "./models/ReportRequest.js";

import AuditLog from "./models/AuditLog.js";
import Notification from "./models/Notification.js";

// Phase 10
import {
  startEmergencyExpiryJob,
  stopEmergencyExpiryJob,
} from "./jobs/emergencyExpiryJob.js";

import {
  getEmergencyConfig,
} from "./config/emergencyConfig.js";

const startServer = async () => {
  try {
    // Validate emergency configuration
    getEmergencyConfig();

    // Existing MongoDB connection
    await connectDB();

    await DoctorPatient.createIndexes();

    console.log("DoctorPatient indexes initialized");

    await MedicalReport.init();

    console.log("MedicalReport model initialized");

    await ReportRequest.createIndexes();

    console.log("ReportRequest indexes initialized");

    await AuditLog.createIndexes();
    console.log("AuditLog indexes initialized");
    await Notification.createIndexes();
    console.log("Notification indexes initialized");

    // Phase 10 - Start emergency expiry job
    startEmergencyExpiryJob();

    // Existing Express server
    app.listen(env.PORT, () => {
      console.log(
        `Server running at http://localhost:${env.PORT}`
      );
    });

  } catch (error) {
    // Phase 10 - Stop job if startup fails
    stopEmergencyExpiryJob();

    console.error(
      `Server startup failed: ${error.message}`
    );

    process.exit(1);
  }
};

// Phase 10 - Cleanup on normal process exit
process.once("exit", () => {
  stopEmergencyExpiryJob();
});

startServer();
