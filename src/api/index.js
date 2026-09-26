import express from "express";

// const users = require("./users/router");
// const auth = require("./auth/router");

import authRoutes from "./auth/auth.route.js";
import forumRoutes from "./forum/forum.route.js";
import jobRoutes from "./job/job.route.js";
import { healthCheck } from "../lib/healthCheck.js";

const api = express();

// API routes
// api.use("/users", users);
// api.use("/auth", auth);

api.get("/health", healthCheck);
api.use("/auth", authRoutes);
api.use("/forum", forumRoutes);
api.use("/jobs", jobRoutes);

export default api;
