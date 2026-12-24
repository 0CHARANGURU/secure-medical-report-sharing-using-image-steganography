
import transporter from "../config/mail.js";
import { env } from "../config/env.js";
import { accountCreatedTemplate } from "../templates/emails/accountCreated.js";
import { passwordResetTemplate } from "../templates/emails/passwordReset.js";

import { passwordChangedTemplate } from "../templates/emails/passwordChanged.js";
import { emailVerificationTemplate } from "../templates/emails/emailVerification.js";

import { emailChangedTemplate } from "../templates/emails/emailChanged.js";

export const sendEmail = async ({ to, subject, text, html }) => {
  const info = await transporter.sendMail({
    from: {
      name: process.env.SMTP_FROM_NAME || "Secure Medical Portal",

      address: env.SMTP_USER,
    },

    to,
    subject,
    text,
    html,
  });

  return info;
};

export const sendAccountCredentials = async ({
  name,
  userId,
  email,
  password,
  role,
}) => {
  const roleName = role.charAt(0).toUpperCase() + role.slice(1);

  const text = accountCreatedTemplate({
    name,
    userId,
    email,
    password,
    role: roleName,

    loginUrl: `${env.CLIENT_URL}/login`,
  });

  return await sendEmail({
    to: email,

    subject: `Your ${roleName} Account Has Been Created`,

    text,
  });
};

export const sendPasswordResetEmail = async ({
  email,
  resetUrl,
  expiryMinutes,
}) => {
  await sendEmail({
    to: email,

    subject: "Password Reset Request",

    html: passwordResetTemplate({
      resetUrl,
      expiryMinutes,
    }),
  });
};

export const sendPasswordChangedEmail = async ({ email }) => {
  await sendEmail({
    to: email,

    subject: "Password Changed Successfully",

    html: passwordChangedTemplate(),
  });
};
export const sendEmailVerification = async ({
  email,
  verificationUrl,
  expiryMinutes,
}) => {
  return await sendEmail({
    to: email,

    subject: "Verify Your New Email Address",

    text: `
            Verify your new email address:

            ${verificationUrl}

            This link expires in ${expiryMinutes} minutes.
        `,

    html: emailVerificationTemplate({
      verificationUrl,
      expiryMinutes,
    }),
  });
};

export const sendEmailChangedNotification = async ({ email }) => {
  return await sendEmail({
    to: email,

    subject: "Your Email Address Has Changed",

    text: `
            Your registered email address has changed.

            Previous login sessions have been invalidated.

            If you did not authorize this change,
            contact the system administrator immediately.
        `,

    html: emailChangedTemplate(),
  });
};
