import "dotenv/config";
import mongoose from "mongoose";

import User from "../models/User.js";
import { ROLES } from "../constants/roles.js";
import { hashPassword } from "../services/passwordService.js";

const seedAdmin = async () => {
    try {
        const {
            MONGO_URI,
            ADMIN_NAME,
            ADMIN_USER_ID,
            ADMIN_EMAIL,
            ADMIN_PASSWORD
        } = process.env;

        if (
            !MONGO_URI ||
            !ADMIN_NAME ||
            !ADMIN_USER_ID ||
            !ADMIN_EMAIL ||
            !ADMIN_PASSWORD
        ) {
            throw new Error(
                "Required admin environment variables are missing"
            );
        }

        if (
            ADMIN_PASSWORD.length < 12 ||
            Buffer.byteLength(ADMIN_PASSWORD, "utf8") > 72
        ) {
            throw new Error(
                "Admin password must be at least 12 characters and at most 72 bytes"
            );
        }

        await mongoose.connect(MONGO_URI);

        const existingAdmin = await User.findOne({
            $or: [
                { email: ADMIN_EMAIL.toLowerCase() },
                { userId: ADMIN_USER_ID.toUpperCase() }
            ]
        });

        if (existingAdmin) {
            console.log(
                "Account with this email or ID already exists"
            );
            return;
        }

        const passwordHash = await hashPassword(
            ADMIN_PASSWORD
        );

        await User.create({
            userId: ADMIN_USER_ID,
            name: ADMIN_NAME,
            email: ADMIN_EMAIL,
            passwordHash,
            role: ROLES.ADMIN,
            isActive: true,
            mustChangePassword: false,
            createdBy: null
        });

        console.log("Administrator created successfully");

    } catch (error) {
        console.error(error.message);
        process.exitCode = 1;

    } finally {
        await mongoose.disconnect();
    }
};

seedAdmin();