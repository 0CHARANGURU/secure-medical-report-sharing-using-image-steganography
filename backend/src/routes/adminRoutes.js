import express from "express";
import { rateLimit } from "express-rate-limit";

import {

    createDoctor,

    createPatient,

    getDoctors,

    getPatients,

    getDoctorDetails,

    getPatientDetails,

    changeAccountStatus,

    resendCredentials,

    getDashboard

} from "../controllers/adminController.js";

import {

    authenticate

} from "../middleware/authMiddleware.js";

import {

    authorize

} from "../middleware/roleMiddleware.js";

import {

    requireActiveUser

} from "../middleware/activeUserMiddleware.js";

import {

    requirePasswordChanged

} from "../middleware/passwordChangeMiddleware.js";

import {

    createDoctorValidator,

    createPatientValidator,

    idValidator,

    accountStatusValidator

} from "../validators/adminValidator.js";

import { ROLES } from "../constants/roles.js";

const router = express.Router();

// Protect every admin route

router.use(

    authenticate,

    requireActiveUser,

    requirePasswordChanged,

    authorize(ROLES.ADMIN)

);

const accountEmailLimiter = rateLimit({

    windowMs: 15 * 60 * 1000,

    max: 30,

    standardHeaders: true,

    legacyHeaders: false,

    message: {
        success: false,
        message: "Too many account email requests"
    }
});

// Dashboard

router.get(
    "/dashboard",
    getDashboard
);

// Doctor accounts

router.post(

    "/doctors",

    accountEmailLimiter,

    createDoctorValidator,

    createDoctor
);

router.get(
    "/doctors",
    getDoctors
);

router.get(

    "/doctors/:id",

    idValidator,

    getDoctorDetails
);

// Patient accounts

router.post(

    "/patients",

    accountEmailLimiter,

    createPatientValidator,

    createPatient
);

router.get(
    "/patients",
    getPatients
);

router.get(

    "/patients/:id",

    idValidator,

    getPatientDetails
);

// Activate or deactivate account

router.patch(

    "/users/:id/status",

    accountStatusValidator,

    changeAccountStatus
);

// Resend credentials

router.post(

    "/users/:id/resend-credentials",

    accountEmailLimiter,

    idValidator,

    resendCredentials
);

export default router;