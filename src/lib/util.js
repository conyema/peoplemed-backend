import crypto from "crypto";
import prisma from "./prisma.js";

/**
 * Generates a clean, unique handle based on full name or email prefix.
 * e.g., "Dr. Chioma Okeke" -> "dr_chioma_okeke" or "dr_chioma_okeke_42"
 */
export const generateUniqueUsername = async (
    firstName = "",
    lastName = "",
    email = "",
) => {
    // 1. Build base string from names or fallback to email handle
    let baseRaw = `${firstName}_${lastName}`.trim();
    if (!firstName && !lastName) {
        baseRaw = email.split("@")[0];
    }

    // 2. Sanitize: convert to lowercase, replace non-alphanumeric chars with underscores
    let baseUsername = baseRaw
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "_")
        .replace(/_+/g, "_") // collapse consecutive underscores
        .replace(/^_+|_+$/g, ""); // trim leading/trailing underscores

    if (!baseUsername) {
        baseUsername = "user";
    }

    let username = baseUsername;
    let isUnique = false;
    let counter = 0;

    // 3. Collision check loop
    while (!isUnique) {
        const existingUser = await prisma.user.findUnique({
            where: { username },
        });

        if (!existingUser) {
            isUnique = true;
        } else {
            counter += 1;
            // Append a random 3-digit number or incremental counter
            const randomNum = Math.floor(100 + Math.random() * 900);
            username = `${baseUsername}_${randomNum}`;
        }
    }

    return username;
};

export function sendSuccess(res, message, data = null, statusCode = 200) {
    const response = {
        success: true,
        message,
        data,
        error: null,
    };

    return res.status(statusCode).json(response);
}

export function sendError(res, statusCode, message, code, details = null) {
    const response = {
        success: false,
        message,
        data: null,
        error: {
            code,
            details,
        },
    };

    return res.status(statusCode).json(response);
}

export const getApplicationStats = (job) => {
    const counts = {
        total: job._count.applications,
        submitted: 0,
        reviewing: 0,
        shortlisted: 0,
        hired: 0,
        rejected: 0,
    };

    /*
        for (const application of job.applications) {
            if (application.status in counts) {
                counts[application.status] += 1;
            }
        } */

    for (const application of job.applications) {
        switch (application.status) {
            case "submitted":
                counts.submitted++;
                break;
            case "reviewing":
                counts.reviewing++;
                break;
            case "shortlisted":
                counts.shortlisted++;
                break;
            case "hired":
                counts.hired++;
                break;
            case "rejected":
                counts.rejected++;
                break;
        }
    }

    return counts;
};

export const generateSecureToken = async () => {
    const plainToken = crypto.randomBytes(32).toString("hex");
    const hashedToken = crypto
        .createHash("sha256")
        .update(plainToken)
        .digest("hex");
    return { plainToken, hashedToken };
};
