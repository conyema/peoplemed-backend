import express from "express";
import rateLimit from "express-rate-limit";

// Import validation schemas and middleware
import validate from "../../middleware/validator.js";
import {} from "../../lib/schemas/schemas.js";
import {
    getCurrentUser,
    getPublicProfile,
    updateRecruiter,
    updateProfessional,
} from "./profile.controller.js";
import { authLimiter } from "../../middleware/rateLimiter.js";
import { authJWT, authorize } from "../../middleware/auth.js";

const router = express.Router();

/**
 * Public Rate-limited Profile Routes  - /api/v1/profile/{route}
 */

router.get(
    "/me",
    authJWT,
    //authorize(["professional", "recruiter", "admin"]),
    getCurrentUser,
);

router.get(
    "/:username",
    authJWT,
    authorize(["professional", "recruiter", "admin"]),
    getPublicProfile,
);

/*
router.get(
    "/:id",
    authJWT,
    //authorize(["professional", "recruiter", "admin"]),
    getUserById,
);
*/
router.patch("/recruiter", authJWT, authorize("recruiter"), updateRecruiter);

router.patch(
    "/professional",
    authJWT,
    authorize("professional"),
    updateProfessional,
);

export default router;
