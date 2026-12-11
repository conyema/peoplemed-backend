import express from "express";
import rateLimit from "express-rate-limit";

// Validation schemas and middleware
import validate from "../../middleware/validator.js";
import { authJWT, authorize } from "../../middleware/auth.js";
import {
    createPostSchema,
    createCommentSchema,
} from "../../lib/schemas/schemas.js";
import { writeLimiter } from "../../middleware/rateLimiter.js";
import {
    getAllPosts,
    getPost,
    addPost,
    addComment,
} from "./forum.controller.js";

const router = express.Router();

/**
 * Forum Routes  - /api/v1/forum/{route}
 */

// List all posts (newest first)
router.get("/posts", getAllPosts);

// Get a single post with its comments
router.get("/posts/:id", getPost);

// Create a post
router.post(
    "/posts",
    writeLimiter,
    validate(createPostSchema),
    authJWT,
    authorize("professional"),
    addPost,
);

// Add a comment to a post
router.post(
    "/posts/:postId/comments",
    writeLimiter,
    validate(createCommentSchema),
    authJWT,
    addComment,
);

export default router;
