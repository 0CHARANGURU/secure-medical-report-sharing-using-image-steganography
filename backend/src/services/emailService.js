import transporter from "../config/mail.js";
import { env } from "../config/env.js";
import {
    accountCreatedTemplate
} from "../templates/emails/accountCreated.js";

export const sendEmail = async ({
    to,
    subject,
    text
}) => {

    const info = await transporter.sendMail({
        from: {
            name:
                process.env.SMTP_FROM_NAME ||
                "Secure Medical Portal",

            address: env.SMTP_USER
        },

        to,
        subject,
        text
    });

    return info;
};

export const sendAccountCredentials = async ({
    name,
    userId,
    email,
    password,
    role
}) => {

    const roleName =
        role.charAt(0).toUpperCase() +
        role.slice(1);

    const text = accountCreatedTemplate({
        name,
        userId,
        email,
        password,
        role: roleName,

        loginUrl: `${env.CLIENT_URL}/login`
    });

    return await sendEmail({

        to: email,

        subject:
            `Your ${roleName} Account Has Been Created`,

        text
    });

};