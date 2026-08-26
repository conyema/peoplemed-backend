import express from "express";
import rateLimit from "express-rate-limit";
import prisma from "../../lib/prisma";
import { authenticate, authorize } from "../middleware/auth";

// Import validation schemas and middleware
import validate from "../../lib/validator.js";
import { createPostSchema, createCommentSchema } from "../../lib/schemas.js";

const router = express.Router();

const writeLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 60,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "Too many requests, please try again later" },
});

// ---------------------------------------------------------------------------
// Posts
// ---------------------------------------------------------------------------

/**
 * GET /api/forum/posts
 * Public — list all posts (newest first).
 */
router.get("/posts", async (req, res) => {
    const posts = await prisma.forumPost.findMany({
        orderBy: { createdAt: "desc" },
        include: {
            author: {
                select: {
                    id: true,
                    email: true,
                    role: true,
                    professional: { select: { fullName: true } },
                },
            },
            _count: { select: { comments: true } },
        },
    });
    return res.json(posts);
});

/**
 * GET /api/forum/posts/:id
 * Public — get a single post with its comments.
 */
router.get("/posts/:id", async (req, res) => {
    const post = await prisma.forumPost.findUnique({
        where: { id: req.params.id },
        include: {
            author: {
                select: {
                    id: true,
                    email: true,
                    role: true,
                    professional: { select: { fullName: true } },
                },
            },
            comments: {
                orderBy: { createdAt: "asc" },
                include: {
                    author: {
                        select: {
                            id: true,
                            email: true,
                            role: true,
                            professional: { select: { fullName: true } },
                        },
                    },
                },
            },
        },
    });

    if (!post) return res.status(404).json({ error: "Post not found" });
    return res.json(post);
});

/**
 * POST /api/forum/posts
 * Professionals only — create a post.
 * Body: { title, content }
 */
router.post(
    "/posts",
    writeLimiter,
    authenticate,
    authorize("professional"),
    async (req, res) => {
        const { title, content } = req.body;

        if (!title || !content) {
            return res
                .status(400)
                .json({ error: "title and content are required" });
        }

        const post = await prisma.forumPost.create({
            data: { title, content, authorId: req.user.id },
            include: {
                author: {
                    select: {
                        id: true,
                        email: true,
                        role: true,
                        professional: { select: { fullName: true } },
                    },
                },
            },
        });
        return res.status(201).json(post);
    },
);

/**
 * DELETE /api/forum/posts/:id
 * Admin only — remove a post (and its comments via cascade).
 */
router.delete(
    "/posts/:id",
    writeLimiter,
    authenticate,
    authorize("admin"),
    async (req, res) => {
        const post = await prisma.forumPost.findUnique({
            where: { id: req.params.id },
        });
        if (!post) return res.status(404).json({ error: "Post not found" });

        await prisma.forumPost.delete({ where: { id: req.params.id } });
        return res.json({ message: "Post deleted successfully" });
    },
);

// ---------------------------------------------------------------------------
// Comments
// ---------------------------------------------------------------------------

/**
 * POST /api/forum/posts/:id/comments
 * Any authenticated user — add a comment to a post.
 * Body: { content, replyTo? }
 */
router.post(
    "/posts/:id/comments",
    writeLimiter,
    authenticate,
    async (req, res) => {
        const { content, replyTo } = req.body;

        if (!content) {
            return res.status(400).json({ error: "content is required" });
        }

        const post = await prisma.forumPost.findUnique({
            where: { id: req.params.id },
        });
        if (!post) return res.status(404).json({ error: "Post not found" });

        const comment = await prisma.forumComment.create({
            data: {
                content,
                postId: req.params.id,
                authorId: req.user.id,
                replyTo: replyTo || null,
            },
            include: {
                author: {
                    select: {
                        id: true,
                        email: true,
                        role: true,
                        professional: { select: { fullName: true } },
                    },
                },
            },
        });
        return res.status(201).json(comment);
    },
);

/**
 * DELETE /api/forum/comments/:id
 * Admin only — remove a comment.
 */
router.delete(
    "/comments/:id",
    writeLimiter,
    authenticate,
    authorize("admin"),
    async (req, res) => {
        const comment = await prisma.forumComment.findUnique({
            where: { id: req.params.id },
        });
        if (!comment)
            return res.status(404).json({ error: "Comment not found" });

        await prisma.forumComment.delete({ where: { id: req.params.id } });
        return res.json({ message: "Comment deleted successfully" });
    },
);

export default router;
