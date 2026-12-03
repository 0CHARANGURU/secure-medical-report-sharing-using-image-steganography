import nodemailer from "nodemailer";
import { env } from "./env.js";

const transporter = nodemailer.createTransport({
  host: env.SMTP_HOST,
  port: env.SMTP_PORT,

  secure: env.SMTP_PORT === 465,

  auth: {
    user: env.SMTP_USER,
    pass: env.SMTP_PASS,
  },
});
transporter
  .verify()
  .then(() => {
    console.log("SMTP server is ready to send emails");
  })
  .catch((error) => {
    console.error("SMTP verification failed:", error.message);
    console.error("SMTP error code:", error.code);
    console.error("SMTP response:", error.response);
  });

export default transporter;

// import nodemailer from "nodemailer";
// import { env } from "./env.js";

// const transporter = nodemailer.createTransport({
//     host: env.SMTP_HOST,

//     port: env.SMTP_PORT,

//     secure: env.SMTP_PORT === 465,

//     requireTLS: env.SMTP_PORT === 587,

//     auth: {
//         user: env.SMTP_USER,
//         pass: env.SMTP_PASS
//     }
// });

// export default transporter;
