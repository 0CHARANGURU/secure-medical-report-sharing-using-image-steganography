import User from "../models/User.js";
import * as existingMail from "./emailService.js";
import { activityNotificationEmail } from "../templates/emails/activityNotification.js";
import { asObjectId } from "../utils/activityValidation.js";

// Use this only for a confirmed newly committed event where an email is desired.
// Account credential/password emails and revocation emails remain in their old services.
// No mail is automatically sent by the audit writer or the read APIs.
export async function sendGenericActivityEmail(recipientId) {
  const _id = asObjectId(recipientId, "recipientId", true);
  const recipient = await User.findOne({ _id, isActive: true })
    .select("email").lean();

  if (!recipient?.email) return { sent: false, reason: "NO_ACTIVE_RECIPIENT" };

  try {
    if (typeof existingMail.sendEmail !== "function") {
      throw new Error("Existing sendEmail export unavailable");
    }

    const result = await existingMail.sendEmail({
      to: recipient.email,
      ...activityNotificationEmail(),
    });

    return { sent: !!result?.accepted?.length };
  } catch {
    // No raw SMTP errors, recipient email addresses or medical data in console.
    console.error("[Activity] Generic notification email failed");
    return { sent: false, reason: "EMAIL_FAILED" };
  }
}
