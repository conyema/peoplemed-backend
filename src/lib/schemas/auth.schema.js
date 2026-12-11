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
