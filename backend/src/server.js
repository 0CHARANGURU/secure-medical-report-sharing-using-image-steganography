import app from "./app.js";
import connectDB from "./config/db.js";
import { env } from "./config/env.js";
// Phase 5
import DoctorPatient from "./models/DoctorPatient.js";
import MedicalReport from "./models/MedicalReport.js";
import ReportRequest from "./models/ReportRequest.js";



const startServer = async () => {
  try {
    await connectDB();
    await DoctorPatient.createIndexes();

    console.log("DoctorPatient indexes initialized"); 

    app.listen(env.PORT, () => {
      console.log(`Server running at http://localhost:${env.PORT}`);
    });
    await MedicalReport.init();

    console.log("MedicalReport model initialized");
    await ReportRequest.createIndexes();

console.log("ReportRequest indexes initialized");
  } catch (error) {
    console.error(`Server startup failed: ${error.message}`);


    process.exit(1);
  }
};

startServer();
