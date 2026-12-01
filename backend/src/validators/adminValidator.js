import {
    body,
    param,
    validationResult
} from "express-validator";

import ApiError from "../utils/ApiError.js";

const validate = (req, res, next) => {

    const errors = validationResult(req);

    if (!errors.isEmpty()) {
        return next(
            new ApiError(
                400,
                errors.array()[0].msg
            )
        );
    }

    next();
};

const commonValidators = [

    body("name")
        .isString()
        .bail()
        .trim()
        .isLength({ min: 2, max: 100 })
        .withMessage("Enter a valid name"),

    body("email")
        .isEmail()
        .withMessage("Enter a valid email")
        .bail()
        .trim()
        .customSanitizer(
            value => value.toLowerCase()
        ),

    body("phone")
        .isString()
        .bail()
        .trim()
        .matches(/^\+?[0-9]{10,15}$/)
        .withMessage("Enter a valid phone number"),

    body("address")
        .optional()
        .isString()
        .bail()
        .trim()
        .isLength({ max: 500 })
];

// Doctor validation

export const createDoctorValidator = [

    ...commonValidators,

    body("specialization")
        .isString()
        .bail()
        .trim()
        .isLength({ min: 2, max: 100 })
        .withMessage("Specialization is required"),

    body("hospitalName")
        .isString()
        .bail()
        .trim()
        .isLength({ min: 2, max: 150 })
        .withMessage("Hospital name is required"),

    body("registrationNumber")
        .isString()
        .bail()
        .trim()
        .isLength({ min: 2, max: 100 })
        .withMessage("Registration number is required"),

    body("qualification")
        .isString()
        .bail()
        .trim()
        .isLength({ min: 2, max: 150 })
        .withMessage("Qualification is required"),

    validate
];

// Patient validation

export const createPatientValidator = [

    ...commonValidators,

    body("dateOfBirth")
        .isISO8601({ strict: true })
        .withMessage("Enter a valid date of birth")
        .bail()
        .custom(value => {

            if (new Date(value) > new Date()) {
                throw new Error(
                    "Date of birth cannot be in the future"
                );
            }

            return true;
        }),

    body("gender")
        .isIn([
            "Male",
            "Female",
            "Other",
            "Not Specified"
        ])
        .withMessage("Invalid gender"),

    body("bloodGroup")
        .optional()
        .isIn([
            "A+",
            "A-",
            "B+",
            "B-",
            "AB+",
            "AB-",
            "O+",
            "O-",
            "Unknown"
        ])
        .withMessage("Invalid blood group"),

    validate
];

// MongoDB ObjectId validation

export const idValidator = [

    param("id")
        .isMongoId()
        .withMessage("Invalid account ID"),

    validate
];

// Account status validation

export const accountStatusValidator = [

    param("id")
        .isMongoId()
        .withMessage("Invalid user ID"),

    body("isActive")
        .custom(value => {

            if (typeof value !== "boolean") {
                throw new Error(
                    "isActive must be true or false"
                );
            }

            return true;
        }),

    validate
];