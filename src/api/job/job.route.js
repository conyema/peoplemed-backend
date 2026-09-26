import { Router } from "express";

// Middleware
import validate from "../../middleware/validator.js";
import { authJWT, authorize } from "../../middleware/auth.js";
import { writeLimiter } from "../../middleware/rateLimiter.js";

// Controllers
import {
    createJob,
    updateJob,
    toggleAiMatching,
    getJobApplicants,
    getMatchedCandidates,
    getJobs,
    getRecommendedJobs,
    applyToJob,
    closeJob,
    publishJob,
    getJobById,
    updateApplicationStatus,
    getRecruiterJobs,
} from "./job.controller.js";

// Validation Schemas
import {
    registerSchema,
    signInSchema,
    createPostSchema,
    createCommentSchema,
    createJobSchema,
    updateJobSchema,
    toggleAiMatchingSchema,
    getJobsSchema,
    jobIdSchema,
    updateApplicationStatusSchema,
} from "../../lib/schemas.js";

const router = Router();

/**
 * Job Routes  - /api/v1/jobs/{route}
 */

// ============================================================
// RECRUITER JOB ROUTES
// ============================================================

// Create job
router.post(
    "/",
    writeLimiter,
    authJWT,
    authorize("recruiter"),
    validate(createJobSchema),
    createJob,
);

router.get("/mine", authJWT, authorize("recruiter"), getRecruiterJobs);

// Update job details
router.put(
    "/:jobId",
    writeLimiter,
    authJWT,
    authorize("recruiter"),
    validate(updateJobSchema),
    updateJob,
);

// Publish draft job
router.patch(
    "/:jobId/publish",
    writeLimiter,
    authJWT,
    authorize("recruiter"),
    validate(jobIdSchema),
    publishJob,
);

// Close active job
router.patch(
    "/:jobId/close",
    writeLimiter,
    authJWT,
    authorize("recruiter"),
    validate(jobIdSchema),
    closeJob,
);

// Toggle AI matching
router.patch(
    "/:jobId/ai-toggle",
    writeLimiter,
    authJWT,
    authorize("recruiter"),
    validate(toggleAiMatchingSchema),
    toggleAiMatching,
);

// View applicants
router.get(
    "/:jobId/applicants",
    authJWT,
    authorize("recruiter"),
    validate(jobIdSchema),
    getJobApplicants,
);

router.patch(
    "/applications/:applicationId/status",
    authJWT,
    authorize("recruiter"),
    validate(updateApplicationStatusSchema),
    updateApplicationStatus,
);

// View matched candidates
router.get(
    "/:jobId/matches",
    authJWT,
    authorize("recruiter"),
    validate(jobIdSchema),
    getMatchedCandidates,
);

router.get("/mine", authJWT, authorize("recruiter"), getRecruiterJobs);

// ============================================================
// PROFESSIONAL JOB ROUTES
// ============================================================

// Recommended jobs
router.get(
    "/recommended",
    authJWT,
    authorize("professional"),
    validate(getJobsSchema),
    getRecommendedJobs,
);

// Browse/search all active jobs
router.get(
    "/",
    authJWT,
    authorize("professional"),
    validate(getJobsSchema),
    getJobs,
);

// Job details
router.get(
    "/:jobId",
    authJWT,
    // authorize("professional"),
    validate(jobIdSchema),
    getJobById,
);

// Apply
router.post(
    "/:jobId/apply",
    writeLimiter,
    authJWT,
    authorize("professional"),
    validate(jobIdSchema),
    applyToJob,
);

/** consider numenclature
 * router.get(
  "/recommended",
  requireAuth,
  requireRole("professional"),
  getRecommendedJobs
);

router.get(
  "/:jobId",
  requireAuth,
  getJobById
);
 */
export default router;
