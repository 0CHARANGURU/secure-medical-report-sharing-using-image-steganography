import User from "../models/User.js";
import Doctor from "../models/Doctor.js";
import Patient from "../models/Patient.js";

import { ROLES } from "../constants/roles.js";

import ApiError from "../utils/ApiError.js";

import {
    generateId
} from "../utils/generateId.js";

import {
    generatePassword
} from "../utils/generatePassword.js";

import {
    hashPassword
} from "./passwordService.js";

import {
    sendAccountCredentials
} from "./emailService.js";

import {
    publicUser
} from "./authService.js";

// Select profile model based on role

const getProfileModel = (role) => {

    if (role === ROLES.DOCTOR) {
        return Doctor;
    }

    if (role === ROLES.PATIENT) {
        return Patient;
    }

    throw new ApiError(400, "Invalid account role");
};

// Common account creation function

const createAccount = async (
    data,
    role,
    adminId
) => {

    const email = data.email.trim().toLowerCase();

    const existingUser = await User.findOne({
        email
    });

    if (existingUser) {
        throw new ApiError(
            409,
            "Email address already exists"
        );
    }

    const ProfileModel = getProfileModel(role);

    // Generate credentials

    const userId = await generateId(role);

    const temporaryPassword = generatePassword();

    const passwordHash = await hashPassword(
        temporaryPassword
    );

    // Select permitted profile fields

    let profileData;

    if (role === ROLES.DOCTOR) {

        profileData = {
            specialization: data.specialization,
            hospitalName: data.hospitalName,
            registrationNumber:
                data.registrationNumber.toUpperCase(),
            qualification: data.qualification,
            phone: data.phone,
            address: data.address || ""
        };

    } else {

        profileData = {
            dateOfBirth: data.dateOfBirth,
            gender: data.gender,
            bloodGroup: data.bloodGroup || "Unknown",
            phone: data.phone,
            address: data.address || ""
        };

    }

    let user;
    let profile;

    // Create user and profile

    try {

        user = await User.create({

            userId,
            name: data.name,
            email,
            passwordHash,
            role,

            isActive: true,

            mustChangePassword: true,

            createdBy: adminId
        });

        profile = await ProfileModel.create({

            userId: user._id,

            ...profileData
        });

    } catch (error) {

        // Remove incomplete account if profile creation fails

        if (user) {
            await User.deleteOne({
                _id: user._id
            });
        }

        if (error.code === 11000) {

            throw new ApiError(
                409,
                "Email, user ID or registration number already exists"
            );

        }

        throw error;
    }

    // Send credentials after database creation

    let emailSent = false;

    try {

        const info = await sendAccountCredentials({

            name: user.name,
            userId: user.userId,
            email: user.email,
            password: temporaryPassword,
            role: user.role

        });

        emailSent = info.accepted?.length > 0;

    } catch {

        console.error(
            `Credential email failed for ${user.userId}`
        );

    }

    return {

        user: publicUser(user),

        profile,

        emailSent
    };
};

// Create doctor

export const createDoctorAccount = async (
    data,
    adminId
) => {

    return await createAccount(
        data,
        ROLES.DOCTOR,
        adminId
    );
};

// Create patient

export const createPatientAccount = async (
    data,
    adminId
) => {

    return await createAccount(
        data,
        ROLES.PATIENT,
        adminId
    );
};

// Get all accounts with profile details

export const getAccounts = async (role) => {

    const ProfileModel = getProfileModel(role);

    const profiles = await ProfileModel.find()
        .populate(
            "userId",
            `
                userId
                name
                email
                role
                isActive
                mustChangePassword
                lastLogin
                createdAt
            `
        )
        .sort({ createdAt: -1 })
        .lean();

    return profiles.filter(profile =>
        profile.userId &&
        profile.userId.role === role
    );
};

// Get individual account details
// id refers to the User document ObjectId

export const getAccountDetails = async (
    role,
    id
) => {

    const ProfileModel = getProfileModel(role);

    const profile = await ProfileModel.findOne({
        userId: id
    }).populate(
        "userId",
        `
            userId
            name
            email
            role
            isActive
            mustChangePassword
            lastLogin
            createdAt
        `
    );

    if (
        !profile ||
        !profile.userId ||
        profile.userId.role !== role
    ) {

        throw new ApiError(
            404,
            "Account not found"
        );

    }

    return profile;
};

// Activate or deactivate an account

export const updateAccountStatus = async (
    id,
    isActive
) => {

    const user = await User.findOneAndUpdate(

        {
            _id: id,

            role: {
                $in: [
                    ROLES.DOCTOR,
                    ROLES.PATIENT
                ]
            }
        },

        {
            $set: {
                isActive
            },

            $inc: {
                tokenVersion: 1
            }
        },

        {
            new: true,
            runValidators: true
        }
    );

    if (!user) {

        throw new ApiError(
            404,
            "Doctor or patient account not found"
        );

    }

    return publicUser(user);
};

export const resendAccountCredentials = async (id) => {

    const user = await User.findOne({
        _id: id,

        role: {
            $in: [
                ROLES.DOCTOR,
                ROLES.PATIENT
            ]
        },

        isActive: true,

        mustChangePassword: true
    });

    if (!user) {

        throw new ApiError(
            400,
            "Credentials cannot be reissued for this account"
        );

    }

    const temporaryPassword = generatePassword();

    const passwordHash = await hashPassword(
        temporaryPassword
    );

    const updatedUser = await User.findOneAndUpdate(

        {
            _id: user._id,

            isActive: true,

            mustChangePassword: true,

            tokenVersion: user.tokenVersion
        },

        {
            $set: {
                passwordHash
            },

            $inc: {
                tokenVersion: 1
            }
        },

        {
            new: true
        }
    );

    if (!updatedUser) {

        throw new ApiError(
            409,
            "Account has changed. Please refresh."
        );

    }

    try {

        const info = await sendAccountCredentials({

            name: updatedUser.name,
            userId: updatedUser.userId,
            email: updatedUser.email,
            password: temporaryPassword,
            role: updatedUser.role

        });

        return {

            user: publicUser(updatedUser),

            emailSent: info.accepted?.length > 0

        };

    } catch {

        return {

            user: publicUser(updatedUser),

            emailSent: false

        };

    }
};