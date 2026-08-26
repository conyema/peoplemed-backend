const express = require("express");

// const users = require("./users/router");
// const auth = require("./auth/router");

import authRoutes from "./routes/auth";
import forumRoutes from "./routes/forum";
import { healthCheck } from "./routes/health";

const api = express();

// API routes
// api.use("/users", users);
// api.use("/auth", auth);
api.get("/health", healthCheck);
api.use("/auth", authRoutes);
api.use("/forum", forumRoutes);

export default api;
