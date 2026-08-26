// src/lib/utils/schemas.js
import { z } from "zod";

// 1. User Registration Schema
export const registerSchema = {
    body: z
        .object({
            email: z.string().email("Invalid email address"),
            password: z
                .string()
                .min(6, "Password must be at least 6 characters long"),
            role: z
                .enum(["professional", "recruiter"], {
                    errorMap: () => ({
                        message:
                            "Role must be either professional or recruiter",
                    }),
                })
                .optional(),
            phoneNumber: z.string().optional(),

            // Professional fields
            fullName: z.string().optional(),
            medicalProfession: z.string().optional(),

            // Recruiter fields
            companyName: z.string().optional(),
            location: z.string().optional(),
        })
        .refine(
            (data) => {
                if (data.role === "professional") {
                    return !!data.fullName && !!data.medicalProfession;
                }
                return true;
            },
            {
                message:
                    "fullName and medicalProfession are required for professional role",
                path: ["fullName"],
            },
        )
        .refine(
            (data) => {
                if (data.role === "recruiter") {
                    return !!data.companyName && !!data.location;
                }
                return true;
            },
            {
                message:
                    "companyName and location are required for recruiter role",
                path: ["companyName"],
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
