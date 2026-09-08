// src/lib/utils/schemas.js
import { z } from "zod";

// User Registration Schema
export const registerSchema = {
    body: z
        .object({
            email: z.email({ error: "Please enter a valid email." }).trim(),
            password: z
                .string()
                .min(8, { error: "Be at least 8 characters long" })
                .regex(/[a-zA-Z]/, { error: "Contain at least one letter." })
                .regex(/[0-9]/, { error: "Contain at least one number." })
                .regex(/[^a-zA-Z0-9]/, {
                    error: "Contain at least one special character.",
                })
                .trim(),
            role: z.enum(["professional", "recruiter"]),
            firstName: z
                .string()
                .min(2, { error: "Name must be at least 2 characters long." })
                .trim()
                .optional(),
            lastName: z
                .string()
                .min(2, { error: "Name must be at least 2 characters long." })
                .trim()
                .optional(),
            medicalProfession: z.string().optional(),

            // Recruiter fields
            institutionName: z.string().optional(),
            institutionType: z.string().optional(),
            location: z.string().optional(),
        })
        .refine(
            (data) => {
                if (data.role === "recruiter") {
                    return !!data.institutionName && !!data.location;
                }
                return true;
            },
            {
                message:
                    "institutionName and location are required for recruiter role",
                path: ["institutionName"],
            },
        ),
};

// 2. Sign In Schema
export const signInSchema = {
    body: z.object({
        email: z.string().email("Invalid email address"),
        password: z.string().min(1, "Password is required"),
    }),
};

// 3. Create Forum Post Schema
export const createPostSchema = {
    body: z.object({
        title: z
            .string()
            .min(3, "Title must be at least 3 characters")
            .max(150, "Title too long"),
        content: z
            .string()
            .min(10, "Post content must be at least 10 characters"),
    }),
};

// 4. Create Forum Comment Schema (Validates UUID param & Body)
export const createCommentSchema = {
    params: z.object({
        postId: z.string().uuid("Invalid post ID format"),
    }),
    body: z.object({
        content: z
            .string()
            .min(1, "Comment cannot be empty")
            .max(1000, "Comment too long"),
    }),
};
