import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import prisma from "../prisma.js";

// Set SUPER_ADMIN_EMAIL in your terminal before running.
const email = process.env.SUPER_ADMIN_EMAIL?.trim().toLowerCase();

async function createSuperAdmin() {
    if (!email) {
        throw new Error("Please provide SUPER_ADMIN_EMAIL.");
    }

    // Never overwrite an existing account.
    const existingUser = await prisma.user.findUnique({
        where: { email },
    });

    if (existingUser) {
        throw new Error(
            `An account with ${email} already exists. No changes were made.`,
        );
    }

    // Generate a cryptographically secure, random password.
    const password = randomBytes(24).toString("base64url");

    // Hash the password using the same algorithm as your login system.
    const hashedPassword = await bcrypt.hash(password, 12);

    const admin = await prisma.user.create({
        data: {
            email,
            username: "superadmin",
            password: hashedPassword,
            role: "admin",
        },
        select: {
            id: true,
            username: true,
            email: true,
            role: true,
        },
    });

    console.log("\nSuper admin created successfully.");
    console.log("-----------------------------------");
    console.log(`Email: ${admin.email}`);
    console.log(`Username: ${admin.username}`);
    console.log(`Role: ${admin.role}`);
    console.log(`Temporary password: ${password}`);
    console.log("-----------------------------------");
    console.log("Save this password securely. It will not be shown again.\n");
}

createSuperAdmin()
    .catch((error) => {
        console.error("Failed to create super admin:", error.message);
        process.exitCode = 1;
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
