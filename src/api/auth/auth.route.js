import express from "express";
import rateLimit from "express-rate-limit";

// Import validation schemas and middleware
import validate from "../../middleware/validator.js";
import {
    // registerSchema,
    professionalSchema,
    recruiterSchema,
    signInSchema,
    verifyEmailSchema,
    resendVerificationSchema,
    passwordResetSchema,
    confirmPasswordResetSchema,
} from "../../lib/schemas/schemas.js";
import {
    getCurrentSession,
    // getCurrentUser,
    // getCurrentToken,
    generateAccessToken,
    login,
    logout,
    register,
    resendVerificationEmail,
    verifyEmail,
    requestPasswordReset,
    confirmPasswordReset,
} from "./auth.controller.js";
import { authLimiter } from "../../middleware/rateLimiter.js";
import { authJWT, authorize } from "../../middleware/auth.js";

const router = express.Router();

/**
 * Public Rate-limited Authentication Routes  - /api/v1/auth/{route}
 */

// router.post("/register", authLimiter, validate(registerSchema), register);
router.post(
    "/register/professional",
    authLimiter,
    validate(professionalSchema),
    register,
);

router.post(
    "/register/recruiter",
    authLimiter,
    validate(recruiterSchema),
    register,
);

router.post("/login", authLimiter, validate(signInSchema), login);

router.post("/logout", authJWT, logout);

router.get(
    "/session",
    authJWT,
    authorize("professional", "recruiter", "admin"),
    getCurrentSession,
);

// router.get("/current-token", authJWT, authorize("admin"), getCurrentToken);
router.post(
    "/generate-token",
    authJWT,
    authorize("admin"),
    generateAccessToken,
);

router.get(
    "/verify-email",
    authLimiter,
    validate(verifyEmailSchema),
    verifyEmail,
);

router.post(
    "/resend-verification",
    authLimiter,
    validate(resendVerificationSchema),
    resendVerificationEmail,
);

router.post(
    "/forgot-password",
    authLimiter,
    validate(passwordResetSchema),
    requestPasswordReset,
);

router.post(
    "/reset-password",
    authLimiter,
    validate(confirmPasswordResetSchema),
    confirmPasswordReset,
);

router.get(
    "/verify-email",
    authLimiter,
    validate(verifyEmailSchema),
    verifyEmail,
);

export default router;
