import express from "express";
import cookieParser from "cookie-parser";

// const users = require("./users/router");
// const auth = require("./auth/router");

import authRoutes from "./auth/auth.route.js";
import adminRoutes from "./admin/admin.route.js";
import forumRoutes from "./forum/forum.route.js";
import jobRoutes from "./job/job.route.js";
import profileRoutes from "./profile/profile.route.js";
import publicRoutes from "./public/public.route.js";
import { healthCheck } from "../lib/healthCheck.js";
import { requireEmailVerification } from "../middleware/auth.js";

const api = express();

// API routes
api.get("/health", healthCheck);

api.use(cookieParser());
api.use("/auth", authRoutes);
api.use("/admin", adminRoutes);
api.use("/public", publicRoutes);
// api.use("/forum", requireEmailVerification, forumRoutes);
api.use("/forum", forumRoutes);
api.use("/jobs", jobRoutes);
api.use("/profile", profileRoutes);

export default api;
