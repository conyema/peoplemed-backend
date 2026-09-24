import express from "express";
import rateLimit from "express-rate-limit";

// Import validation schemas and middleware
import validate from "../../middleware/validator.js";
import { registerSchema, signInSchema } from "../../lib/schemas.js";
import { getCurrentUser, login, register } from "./auth.controller.js";
import { authLimiter } from "../../middleware/rateLimiter.js";
import { authJWT, authorize } from "../../middleware/auth.js";

const router = express.Router();

/**
 * Public Rate-limited Authentication Routes  - /api/v1/auth/{route}
 */

router.post("/register", authLimiter, validate(registerSchema), register);
router.post("/login", authLimiter, validate(signInSchema), login);
router.get(
    "/me",
    authJWT,
    //authorize(["professional", "recruiter", "admin"]),
    getCurrentUser,
);
export default router;
