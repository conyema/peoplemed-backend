// Required Libraries
import express, { json, urlencoded } from "express";
import cors from "cors";
import { config } from "dotenv";
import logger from "morgan";
import helmet from "helmet";

import errorHandler from "./middleware/errorHandler.js";
import api from "./api/index.js";

const app = express();

// Middleware
app.use(helmet());
app.use(cors());
app.use(logger("combined"));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use("/v1", api);
// app.use("/api/v1", api);

// Catch-all 404 handler
/* app.use((req, res) => {
    res.status(404).json({ error: "Route not found" });
}); 

app.use("/", (req, res) => {
    res.json({ message: "Welcome to PeopleMed backend server API." });
});
*/

app.use("/{*splat}", (req, res) => {
    // res.redirect('/');
    // res.redirect('/api/v1');
    res.status(404).json({
        success: false,
        message: `Route ${req.method} ${req.originalUrl} not found`,
    });
});

// Default error handler
app.use(errorHandler);

export default app;
