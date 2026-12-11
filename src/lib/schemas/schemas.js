// src/lib/utils/schemas.js
import { z } from "zod";

// ==========================================
// 1. AUTHENTICATION SCHEMAS
// ==========================================
export const professionalSchema = z.object({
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

    // location: z.string().optional(),
    country: z.string().optional(),
    city: z.string().optional(),
    // phoneNumber: z.string().optional(),
    phoneNumber: z.e164().optional(),

    // Only Professional
    specialization: z.string().optional(),
    verificationStatus: z.string().optional(),
    nyscCertUrl: z.string().optional(),
    licenceNumber: z.string().optional(),
});

export const recruiterSchema = z.object({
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

    // location: z.string().optional(),
    country: z.string(),
    city: z.string(),
    // phoneNumber: z.string().optional(),
    phoneNumber: z.e164().optional(),

    // Only Recruiters
    institutionName: z.string(),
    institutionType: z.string(),
    cacReg: z.string().optional(),
    isVerified: z.boolean().optional(),
});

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
                .trim(),
            lastName: z
                .string()
                .min(2, { error: "Name must be at least 2 characters long." })
                .trim(),
            specialization: z.string().optional(),

            // Recruiter fields
            institutionName: z.string().optional(),
            institutionType: z.string().optional(),
            location: z.string().optional(),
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

export const signInSchema = {
    body: z.object({
        email: z.string().email("Invalid email address"),
        password: z.string().min(1, "Password is required"),
    }),
};

export const verifyEmailSchema = {
    query: z.object({
        token: z.string().min(1, "Verification token is required"),
        email: z.string().email("Invalid email format"),
    }),
};

export const resendVerificationSchema = {
    body: z.object({
        email: z.string().email("Invalid email format"),
    }),
};

export const passwordResetSchema = {
    body: z.object({
        email: z.string().email("Invalid email format"),
    }),
};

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

// ==========================================
// 3. JOB SCHEMAS
// ==========================================

// Shared URL/UUID/Param helpers
export const jobIdSchema = {
    params: z.object({
        jobId: z.string().uuid("Invalid job ID format"),
    }),
};

export const professionalIdSchema = {
    params: z.object({
        professionalId: z.string().uuid("Invalid professional ID format"),
    }),
};

export const adminListQuerySchema = {
    query: z.object({
        page: z.coerce.number().int().min(1).default(1),
        limit: z.coerce.number().int().min(1).max(100).default(20),
    }),
};

// Query filters for browsing jobs
export const getJobsSchema = {
    query: z.object({
        title: z.string().optional(),
        state: z.string().optional(),
        jobType: z
            .enum(["full_time", "part_time", "locum", "contract"])
            .optional(),
        workArrangement: z.enum(["on_site", "hybrid", "remote"]).optional(),
        educationRequirements: z
            .enum([
                "diploma",
                "hnd",
                "bachelors",
                "masters",
                "doctorate",
                "other",
            ])
            .optional(),
        search: z.string().optional(),
        page: z.coerce.number().int().min(1).default(1),
        limit: z.coerce.number().int().min(1).max(50).default(20),
    }),
};

// Object schema for creating or updating a job
const createJobBodySchema = z.object({
    jobTitle: z.string().min(3, "Job title is required"),
    status: z.enum(["draft", "active", "closed"]).default("draft"),
    state: z.string().min(2, "State location is required"),
    jobType: z
        .enum(["full_time", "part_time", "locum", "contract"])
        .default("full_time"),
    workArrangement: z.enum(["on_site", "hybrid", "remote"]).default("on_site"),
    educationRequirements: z
        .enum(["diploma", "hnd", "bachelors", "masters", "doctorate", "other"])
        .default("bachelors"),

    requiredExperience: z.coerce
        .number()
        .int()
        .min(0, "Required experience must be 0 or greater"),
    /*requiredExperience: z
        .number()
        .int()
        .min(0, "Required experience must be 0 or greater"),*/
    requiredSkills: z
        .array(z.string())
        .min(1, "At least one skill is required"),
    certifications: z.array(z.string()).default([]),

    salaryMin: z.coerce.number().finite().nonnegative().optional(),
    salaryMax: z.coerce.number().finite().nonnegative().optional(),
    salaryCurrency: z.string().default("NGN"),
    salaryPeriod: z.enum(["hourly", "daily", "monthly", "yearly"]).optional(),

    jobDescription: z
        .string()
        .min(20, "Job description must be at least 20 characters"),
    responsibility: z.string().min(10, "Responsibility details are required"),

    applicationDeadline: z
        .string()
        .datetime("Invalid date format")
        .nullable()
        .optional(),
    aiMatchingEnabled: z.boolean().default(false),
});

// Helper refinement function to check salary range
const validateSalaryRange = (data) => {
    if (data.salaryMin !== undefined && data.salaryMax !== undefined) {
        return data.salaryMax >= data.salaryMin;
    }
    return true;
};

// 2. Export createJobSchema with refinement applied
export const createJobSchema = {
    body: createJobBodySchema.refine(validateSalaryRange, {
        message: "salaryMax must be greater than or equal to salaryMin",
        path: ["salaryMax"],
    }),
};

// 3. Export updateJobSchema using .partial() on the raw schema, then applying refinement
export const updateJobSchema = {
    params: z.object({
        jobId: z.string().uuid("Invalid job ID format"),
    }),
    body: createJobBodySchema.partial().refine(validateSalaryRange, {
        message: "salaryMax must be greater than or equal to salaryMin",
        path: ["salaryMax"],
    }),
};

export const updateApplicationStatusSchema = {
    body: z.object({
        status: z.enum(["reviewing", "shortlisted", "rejected", "hired"]),
    }),
};

// AI Toggle Schema
export const toggleAiMatchingSchema = {
    params: jobIdSchema.params,
    body: z.object({
        enabled: z.boolean(),
    }),
};
