export const emailVerificationTemplate = ({
  verificationUrl,
  expiryMinutes,
}) => {
  return `
        <!DOCTYPE html>
        <html>
        <body style="
            font-family: Arial, sans-serif;
            background-color: #f4f6f9;
            padding: 30px;
        ">

            <div style="
                max-width: 600px;
                margin: auto;
                background: white;
                padding: 30px;
                border-radius: 10px;
            ">

                <h2 style="color: #087f8c;">
                    Medical Sharing System
                </h2>

                <h3>Verify Your New Email Address</h3>

                <p>
                    We received a request to register
                    this email address with your account.
                </p>

                <p>
                    Click the button below to verify
                    your new email address.
                </p>

                <a href="${verificationUrl}"
                    style="
                        display: inline-block;
                        background: #087f8c;
                        color: white;
                        padding: 12px 24px;
                        text-decoration: none;
                        border-radius: 5px;
                    ">
                    Verify Email Address
                </a>

                <p>
                    This link expires in
                    <strong>
                        ${expiryMinutes} minutes.
                    </strong>
                </p>

                <p>
                    If you did not request this change,
                    please ignore this email.
                </p>

                <hr />

                <p style="
                    color: #777;
                    font-size: 13px;
                ">
                    This is an automated email.
                    Please do not reply.
                </p>

            </div>

        </body>
        </html>
    `;
};
