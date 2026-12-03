export const emailChangedTemplate = () => {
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

                <h3>Email Address Changed</h3>

                <p>
                    Your registered email address has
                    been successfully changed.
                </p>

                <p>
                    For security reasons, your previous
                    login sessions have been invalidated.
                </p>

                <p>
                    Please log in again using your
                    updated account credentials.
                </p>

                <p>
                    If you did not authorize this change,
                    contact the system administrator
                    immediately.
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
