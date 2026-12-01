import asyncHandler from "../utils/asyncHandler.js";

import { ROLES } from "../constants/roles.js";

import {

    createDoctorAccount,

    createPatientAccount,

    getAccounts,

    getAccountDetails,

    updateAccountStatus,

    resendAccountCredentials

} from "../services/accountService.js";

import {

    getAdminDashboardStats

} from "../services/dashboardService.js";

// Create Doctor

export const createDoctor = asyncHandler(
    async (req, res) => {

        const result = await createDoctorAccount(
            req.body,
            req.user._id
        );

        res.status(201).json({

            success: true,

            message: result.emailSent

                ? "Doctor account created and credentials emailed"

                : "Doctor account created but email failed",

            data: result
        });
    }
);

// Create Patient

export const createPatient = asyncHandler(
    async (req, res) => {

        const result = await createPatientAccount(
            req.body,
            req.user._id
        );

        res.status(201).json({

            success: true,

            message: result.emailSent

                ? "Patient account created and credentials emailed"

                : "Patient account created but email failed",

            data: result
        });
    }
);

// Get all doctors

export const getDoctors = asyncHandler(
    async (req, res) => {

        const doctors = await getAccounts(
            ROLES.DOCTOR
        );

        res.status(200).json({

            success: true,

            count: doctors.length,

            data: doctors
        });
    }
);

// Get all patients

export const getPatients = asyncHandler(
    async (req, res) => {

        const patients = await getAccounts(
            ROLES.PATIENT
        );

        res.status(200).json({

            success: true,

            count: patients.length,

            data: patients
        });
    }
);

// Get individual doctor

export const getDoctorDetails = asyncHandler(
    async (req, res) => {

        const doctor = await getAccountDetails(
            ROLES.DOCTOR,
            req.params.id
        );

        res.status(200).json({

            success: true,

            data: doctor
        });
    }
);

// Get individual patient

export const getPatientDetails = asyncHandler(
    async (req, res) => {

        const patient = await getAccountDetails(
            ROLES.PATIENT,
            req.params.id
        );

        res.status(200).json({

            success: true,

            data: patient
        });
    }
);

// Update account status

export const changeAccountStatus = asyncHandler(
    async (req, res) => {

        const user = await updateAccountStatus(

            req.params.id,

            req.body.isActive
        );

        res.status(200).json({

            success: true,

            message: user.isActive

                ? "Account activated successfully"

                : "Account deactivated successfully",

            data: user
        });
    }
);

// Resend temporary credentials

export const resendCredentials = asyncHandler(
    async (req, res) => {

        const result = await resendAccountCredentials(
            req.params.id
        );

        res.status(200).json({

            success: true,

            message: result.emailSent

                ? "New credentials emailed successfully"

                : "Password regenerated but email failed",

            data: result
        });
    }
);

// Admin dashboard

export const getDashboard = asyncHandler(
    async (req, res) => {

        const stats = await getAdminDashboardStats();

        res.status(200).json({

            success: true,

            data: stats
        });
    }
);