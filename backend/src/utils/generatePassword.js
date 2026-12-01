import crypto from "node:crypto";

export const generatePassword = () => {

    return crypto
        .randomBytes(18)
        .toString("base64url");

};