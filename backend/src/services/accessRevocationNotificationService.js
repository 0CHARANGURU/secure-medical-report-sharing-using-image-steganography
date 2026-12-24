import User from "../models/User.js";
import { ROLES } from "../constants/roles.js";
// Use the existing file that exports sendEmail; rename this import if needed.
import { sendEmail } from "./emailService.js";

// Best-effort notification. The database revocation has already committed.
// No report names, patient details, revocation reasons, links, or files in email.
export const notifyDoctorsOfRevocation = async (request) => {
  const doctorIds = [...new Set([
    request.requesterDoctorId?._id ?? request.requesterDoctorId,
    request.recipientDoctorId?._id ?? request.recipientDoctorId,
  ].filter(Boolean).map(String))];

  if (!doctorIds.length) return { sent: 0, failed: 0, skipped: 0 };

  const doctors = await User.find({
    _id: { $in: doctorIds },
    role: ROLES.DOCTOR,
    isActive: true,
  }).select("_id email").lean();

  const emails = [...new Set(doctors.map(d => d.email)
    .filter(email => typeof email === "string" && email.trim())
    .map(email => email.trim()))];

  const results = await Promise.allSettled(
    emails.map(async to => {
      const info = await sendEmail({
        to,
        subject: "Medical portal access update",
        text: "A shared report permission has been withdrawn. Please sign in to the Secure Medical Portal to review your current access permissions.",
      });
      // SMTP acceptance is not a guarantee of inbox delivery.
      if (Array.isArray(info?.rejected) && info.rejected.length) {
        throw new Error("SMTP rejected notification");
      }
    }),
  );

  return {
    sent: results.filter(r => r.status === "fulfilled").length,
    failed: results.filter(r => r.status === "rejected").length,
    skipped: Math.max(0, doctorIds.length - emails.length),
  };
};