import { body, validationResult } from "express-validator";
import ApiError from "../utils/ApiError.js";

const validate = (req, res, next) => {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
        return next(
            new ApiError(400, errors.array()[0].msg)
        );
    }

    next();
};

const validPasswordSize = (value) =>
    Buffer.byteLength(value, "utf8") <= 72;

export const loginValidator = [
    body("identifier")
        .isString()
        .bail()
        .trim()
        .isLength({ min: 1, max: 254 })
        .withMessage("Enter a valid user ID or email"),

    body("password")
        .isString()
        .bail()
        .notEmpty()
        .custom(validPasswordSize)
        .withMessage("Invalid password"),

    validate
];

export const firstLoginValidator = [
    body("currentPassword")
        .isString()
        .bail()
        .notEmpty()
        .custom(validPasswordSize),

    body("newPassword")
        .isString()
        .bail()
        .isLength({ min: 12 })
        .withMessage("Use at least 12 characters")
        .custom(validPasswordSize)
        .withMessage("Password must not exceed 72 bytes"),

    validate
];