
export function activityNotificationEmail() {
  const subject = "New account notification";

  const text =
    "You have a new notification. " +
    "Sign in to your account using your usual secure portal.";

  const html = `
    <div style="
      font-family: Arial, sans-serif;
      max-width: 560px;
      margin: 0 auto;
      padding: 24px;
      color: #1f2937;
    ">

      <h2 style="font-size: 20px;">
        New account notification
      </h2>

      <p>
        You have a new notification.
      </p>

      <p>
        Sign in to your account using your usual
        secure portal.
      </p>

      <p style="
        font-size: 13px;
        color: #64748b;
      ">
        Please do not reply to this automated message.
      </p>

    </div>
  `;

  return {
    subject,
    text,
    html,
  };
}
