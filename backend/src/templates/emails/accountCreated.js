export const accountCreatedTemplate = ({
  name,
  userId,
  email,
  password,
  role,
  loginUrl,
}) => {
  return `
Hello ${name},

Your account has been created successfully
in the Secure Medical Report Sharing System.

Account Information
-------------------
User ID: ${userId}
Email: ${email}
Role: ${role}
Temporary Password: ${password}

Login here:
${loginUrl}

For security reasons, you must change your
temporary password immediately after your
first login.

Please do not share your credentials
with anyone.

Regards,
Secure Medical Portal
System Administrator
    `.trim();
};
