const express = require("express");

// const users = require("./users/router");
// const auth = require("./auth/router");

import authRoutes from "./auth/auth.route";
import forumRoutes from "./forum/forum.route";
import jobRoutes from "./job/job.route";
import { healthCheck } from "../lib/healthCheck";

const api = express();

// API routes
// api.use("/users", users);
// api.use("/auth", auth);

api.get("/health", healthCheck);
api.use("/auth", authRoutes);
api.use("/forum", forumRoutes);
api.use("/jobs", jobRoutes);

export default api;
