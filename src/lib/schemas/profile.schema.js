import { z } from "zod";

export const professionalBodySchema = z.object({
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
    yearsOfExperience: z.coerce.number().int().min(0),
    //yearsOfExperience: z.number().int(),
    specialization: z.string().optional(),
    verificationStatus: z.string().optional(),
    nyscCertUrl: z.string().optional(),
    licenceNumber: z.string().optional(),
});

export const recruiterBodySchema = z.object({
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
});

export const updateRecruiterSchema = {
    params: z.object({
        // profileId: z.string().uuid("Invalid job ID format"),
        userName: z.string(),
    }),
    body: recruiterBodySchema.partial(),
};

export const updateProfessionalSchema = {
    params: z.object({
        // profileId: z.string().uuid("Invalid job ID format"),
        userName: z.string(),
    }),
    body: professionalBodySchema.partial(),
};

import { z } from "zod";

export const updateProfileSchema = z.object({
    username: z
        .string()
        .min(3)
        .max(30)
        .regex(
            /^[a-z0-9_]+$/,
            "Username can only contain lowercase letters, numbers and underscores",
        )
        .optional(),

    firstName: z.string().trim().min(2).max(80).optional(),
    lastName: z.string().trim().min(2).max(80).optional(),

    headline: z.string().trim().max(150).optional(),
    bio: z.string().trim().max(1000).optional(),

    phoneNumber: z.string().trim().max(30).optional(),
    location: z.string().trim().max(150).optional(),

    specialization: z.string().trim().max(150).optional(),

    institutionName: z.string().trim().max(200).optional(),
    institutionType: z.string().trim().max(100).optional(),

    website: z.string().trim().url().optional().or(z.literal("")),
    linkedinUrl: z.string().trim().url().optional().or(z.literal("")),

    avatarUrl: z.string().url().optional().or(z.literal("")),

    skills: z.array(z.string().trim().min(1).max(50)).max(30).optional(),
});
