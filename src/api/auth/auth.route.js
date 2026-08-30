import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import rateLimit from "express-rate-limit";
import prisma from "../../lib/prisma.js";

// Import validation schemas and middleware
import validate from "../../../archive/validator.js";
import { registerSchema, signInSchema } from "../../lib/schemas.js";
import { access } from "node:fs";

const router = express.Router();

const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "Too many requests, please try again later" },
});

/**
 * POST /api/auth/register
 * Body: { email, password, role, fullName?, phoneNumber?, specialization?,
 *         nyscCertUrl?, licenceNumber?, companyName?, location? }
 */
router.post(
    "/register",
    authLimiter,
    validate(registerSchema),
    async (req, res) => {
        const {
            email,
            password,
            role = "professional",
            // Professional fields
            fullName,
            phoneNumber,
            specialization,
            nyscCertUrl,
            licenceNumber,
            // Recruiter fields
            companyName,
            location,
        } = req.body;

        if (!email || !password) {
            return res
                .status(400)
                .json({ error: "email and password are required" });
        }

        const allowedRoles = ["professional", "recruiter"];
        if (!allowedRoles.includes(role)) {
            return res
                .status(400)
                .json({ error: "role must be professional or recruiter" });
        }

        if (role === "professional" && !fullName) {
            return res
                .status(400)
                .json({ error: "fullName is required for professionals" });
        }
        if (role === "recruiter" && !companyName) {
            return res
                .status(400)
                .json({ error: "companyName is required for recruiters" });
        }

        const existing = await prisma.user.findUnique({ where: { email } });
        if (existing) {
            return res.status(409).json({ error: "Email already registered" });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const user = await prisma.user.create({
            data: {
                email,
                password: hashedPassword,
                role,
                ...(role === "professional" && {
                    professional: {
                        create: {
                            fullName,
                            phoneNumber,
                            specialization,
                            nyscCertUrl,
                            licenceNumber,
                        },
                    },
                }),
                ...(role === "recruiter" && {
                    recruiter: {
                        create: { companyName, phoneNumber, location },
                    },
                }),
            },
            include: { professional: true, recruiter: true },
        });

        const token = jwt.sign(
            { id: user.id, email: user.email, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRES_IN || "7d" },
        );

        const { password: _pw, ...safeUser } = user;
        return res.status(201).json({ token, user: safeUser });
    },
);

/**
 * POST /api/auth/login
 * Body: { email, password }
 */
router.post("/login", authLimiter, validate(signInSchema), async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res
            .status(400)
            .json({ error: "email and password are required" });
    }

    const user = await prisma.user.findUnique({
        where: { email },
        include: { professional: true, recruiter: true },
    });

    if (!user || !(await bcrypt.compare(password, user.password))) {
        return res.status(401).json({ error: "Invalid credentials" });
    }

    const token = jwt.sign(
        { id: user.id, email: user.email, role: user.role },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN || "7d" },
    );

    const { password: _pw, ...safeUser } = user;

    return res.status(200).json({
        status: "success",
        data: {
            token: token,
            // user: safeUser,
            userId: user.id,
            role: safeUser.role,
        },
    });
});

export default router;
