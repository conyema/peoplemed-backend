// src/lib/utils/schemas.js
import { z } from "zod";

// ==========================================
// 2. FORUM SCHEMAS
// ==========================================

export const createPostSchema = {
    body: z.object({
        title: z
            .string()
            .min(3, "Title must be at least 3 characters")
            .max(150, "Title is too long"),
        content: z
            .string()
            .min(10, "Post content must be at least 10 characters"),
    }),
};

export const createCommentSchema = {
    params: z.object({
        postId: z.string().uuid("Invalid post ID format"),
    }),
    body: z.object({
        content: z
            .string()
            .min(1, "Comment cannot be empty")
            .max(1000, "Comment is too long"),
        replyTo: z.string().uuid("Invalid parent comment ID").optional(),
    }),
};
