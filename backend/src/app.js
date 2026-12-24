
import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import axios from "axios";
import mongoose from "mongoose";

// Configuration
import { env } from "./config/env.js";
import cloudinary from "./config/cloudinary.js";

// Routes
import authRoutes from "./routes/authRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import reportRoutes from "./routes/reportRoutes.js";

// Phase 5 Routes
import relationshipRoutes from "./routes/relationshipRoute.js";
import directoryRoutes from "./routes/directoryRoute.js";

// Utilities
import ApiError from "./utils/ApiError.js";

// Middleware
import { errorMiddleware } from "./middleware/errorMiddleware.js";

import reportRequestRoutes from "./routes/reportRequestRoutes.js";

import consentRoutes from "./routes/consentRoutes.js";

import emergencyRoutes from "./routes/emergencyRoutes.js";

import accessRevocationRoutes   from "./routes/accessRevocationRoutes.js";

import notificationRoutes from "./routes/notificationRoutes.js";
import auditRoutes from "./routes/auditRoutes.js";

const app = express();

// ================================
// 1. SECURITY MIDDLEWARE
// ================================

app.use(helmet());

// ================================
// 2. CORS CONFIGURATION
// ================================

app.use(
    cors({
        origin: env.CLIENT_URL,
        credentials: true,
        exposedHeaders: [
            "Content-Disposition",
            "X-Stego-SHA256",
            "X-Integrity-Verified",
    ],
    }),
);

// ================================
// 3. REQUEST PARSING
// ================================

app.use(express.json({ limit: "100kb" }));

app.use(
    express.urlencoded({
        extended: true,
        limit: "100kb",
    }),
);

app.use(cookieParser());

// ================================
// 4. CSRF PROTECTION
// ================================

app.use("/api", (req, res, next) => {
    const safeMethods = [
        "GET",
        "HEAD",
        "OPTIONS"
    ];

    if (safeMethods.includes(req.method)) {
        return next();
    }

    if (req.get("origin") !== env.CLIENT_URL) {
        return next(
            new ApiError(
                403,
                "Untrusted request origin"
            )
        );
    }

    next();
});

// ================================
// 5. BASIC ROUTE
// ================================

app.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Medical Report Sharing Backend Running",
    });
});

// ================================
// 6. BACKEND AND MONGODB HEALTH
// ================================

app.get("/api/health", (req, res) => {
    const databaseConnected =
        mongoose.connection.readyState === 1;

    res.status(
        databaseConnected ? 200 : 503
    ).json({
        success: databaseConnected,
        service: "Node.js Backend",
        status: "running",
        database: databaseConnected
            ? "connected"
            : "disconnected",
    });
});

// ================================
// 7. PYTHON SERVICE HEALTH
// ================================

app.get("/api/health/python", async (req, res) => {
    try {
        const response = await axios.get(
            `${env.STEGO_API_URL}/health`,
            {
                timeout: 5000,
            }
        );

        res.status(200).json({
            success: true,
            message: "Python service connected",
            data: response.data,
        });

    } catch (error) {
        res.status(503).json({
            success: false,
            message: "Python service unavailable",
        });
    }
});

// ================================
// 8. CLOUDINARY HEALTH
// ================================

if (env.NODE_ENV === "development") {
    app.get(
        "/api/health/cloudinary",
        async (req, res) => {
            try {
                const response =
                    await cloudinary.api.ping();

                res.status(200).json({
                    success: true,
                    message: "Cloudinary connected",
                    data: response,
                });

            } catch (error) {
                res.status(503).json({
                    success: false,
                    message: "Cloudinary connection failed",
                });
            }
        }
    );
}

// ================================
// 9. APPLICATION ROUTES
// ================================

// Phase 2 - Authentication
app.use("/api/auth", authRoutes);

// Phase 3 - Admin Management
app.use("/api/admin", adminRoutes);

// Phase 4 - User Profile Management
app.use("/api/users", userRoutes);

// Phase 5 - Doctor-Patient Relationship
app.use("/api/relationships", relationshipRoutes);

// Phase 5 - Patient and Doctor Directory
app.use("/api/directory", directoryRoutes);

// Future Phases

// app.use("/api/doctors", doctorRoutes);
// app.use("/api/patients", patientRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/requests", reportRequestRoutes);
app.use("/api/consents", consentRoutes);
app.use("/api/emergencies", emergencyRoutes);
// Phase 11 - Patient Access Revocation
app.use("/api/access-grants",accessRevocationRoutes);
// Phase 12 - Notifications and audit history
app.use("/api/notifications", notificationRoutes);
app.use("/api/audit", auditRoutes);

// ================================
// 10. INVALID ROUTE HANDLER
// ================================

app.use((req, res, next) => {
    next(
        new ApiError(
            404,
            "Route not found"
        )
    );
});

// ================================
// 11. GLOBAL ERROR HANDLER
// ================================

app.use(errorMiddleware);

export default app;
