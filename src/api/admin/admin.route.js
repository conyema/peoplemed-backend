import express from "express";
import validate from "../../middleware/validator.js";
import { authJWT, authorize } from "../../middleware/auth.js";
import {
    professionalIdSchema,
    adminListQuerySchema,
} from "../../lib/schemas/schemas.js";
import {
    getAllProfessionals,
    getProfessionalExperience,
    getAllJobs,
} from "./admin.controller.js";

const router = express.Router();

/**
 * Admin Routes  - /api/v1/admin/{route}
 * Access: Admin only
 */

// Get all professionals (bulk) with profiles and experiences
router.get(
    "/professionals",
    authJWT,
    authorize("admin"),
    getAllProfessionals,
);

// Get professional experience by professional ID
router.get(
    "/professionals/:professionalId/experience",
    authJWT,
    authorize("admin"),
    validate(professionalIdSchema),
    getProfessionalExperience,
);

// Get all jobs (bulk)
router.get("/jobs", authJWT, authorize("admin"), getAllJobs);

export default router;
