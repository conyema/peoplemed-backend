import express from "express";
import rateLimit from "express-rate-limit";

import { getPublicJobs } from "./public.controller.js";
import { authLimiter } from "../../middleware/rateLimiter.js";

const router = express.Router();

router.get("/job-board", authLimiter, getPublicJobs);

export default router;
