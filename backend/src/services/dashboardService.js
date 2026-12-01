import User from "../models/User.js";
import { ROLES } from "../constants/roles.js";

export const getAdminDashboardStats = async () => {

    const [

        totalDoctors,

        totalPatients,

        activeDoctors,

        activePatients,

        inactiveDoctors,

        inactivePatients,

        pendingFirstLogin

    ] = await Promise.all([

        User.countDocuments({
            role: ROLES.DOCTOR
        }),

        User.countDocuments({
            role: ROLES.PATIENT
        }),

        User.countDocuments({
            role: ROLES.DOCTOR,
            isActive: true
        }),

        User.countDocuments({
            role: ROLES.PATIENT,
            isActive: true
        }),

        User.countDocuments({
            role: ROLES.DOCTOR,
            isActive: false
        }),

        User.countDocuments({
            role: ROLES.PATIENT,
            isActive: false
        }),

        User.countDocuments({

            role: {
                $in: [
                    ROLES.DOCTOR,
                    ROLES.PATIENT
                ]
            },

            mustChangePassword: true
        })

    ]);

    return {

        totalDoctors,

        totalPatients,

        totalUsers:
            totalDoctors + totalPatients,

        activeDoctors,

        activePatients,

        activeUsers:
            activeDoctors + activePatients,

        inactiveDoctors,

        inactivePatients,

        inactiveUsers:
            inactiveDoctors + inactivePatients,

        pendingFirstLogin

    };
};