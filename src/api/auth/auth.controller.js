import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import Debug from "debug";
import crypto from "crypto";

import * as authDao from "./auth.dao.js";
import { generateUniqueUsername, generateSecureToken } from "../../lib/util.js";
import {
    sendPasswordResetEmail,
    sendVerificationEmail,
} from "../../lib/mailer.js";
import { verifyEmailHtml } from "../../lib/emailTemplates.js";

import prisma from "../../lib/prisma.js";
import { date } from "zod";

const debug = Debug("app:auth");

export const register = async (req, res, next) => {
    const {
        email,
        password,
        //firstName = "",
        //lastName = "",
        role,
        ...profileData
    } = req.body;

    // debug("Request Body: %o", req.body);

    /*if (!email || !password) {
        return res.status(400).json({
            success: false,
            message: "Email and password are required.",
        });
    }*/

    try {
        const existingUser = await authDao.getUserByEmail(email);

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "User with this email already exists.",
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const username = await generateUniqueUsername(
            profileData?.firstName,
            profileData?.lastName,
            email,
        );
        const { plainToken, hashedToken } = await generateSecureToken();
        const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 Hours

        const userData = {
            email,
            password: hashedPassword,
            role,
            username,
            emailVerificationToken: hashedToken,
            emailVerificationExpires: expiresAt,
        };

        const newUser = await authDao.createUserWithProfile(
            userData,
            profileData,
        );

        // Non-blocking async send (or send to queue)
        sendVerificationEmail(email, plainToken).catch((err) => {
            debug("Error sending verification email:", err);
        });

        // const { password: _pw, ...safeUser } = newUser;
        // return res.status(201).json({ token, user: safeUser });

        return res.status(201).json({
            success: true,
            // message: "User registration successful.",
            // message: "A verification email has been sent. Please check your inbox.",
            message:
                "Registration successful. Please check your email to verify your account.",
            data: {
                userId: newUser.id,
                role: newUser.role,
            },
        });
    } catch (error) {
        debug(error);
        // next(error);

        return res.status(500).json({
            success: false,
            message: "User registration failed.",
        });
    }
};

export const login = async (req, res, next) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({
            success: false,
            message: "Email and password are required.",
        });
    }

    try {
        const user = await authDao.getUserByEmail(email);

        if (!user || !(await bcrypt.compare(password, user.password))) {
            return res.status(401).json({
                success: false,
                message: "Invalid credentials",
            });
        }

        const token = jwt.sign(
            // { id: user.id, role: user.role },
            {
                id: user.id,
                role: user.role,
                profileId: user.professional?.id || user.recruiter?.id,
                username: user.username,
            },
            process.env.JWT_SECRET,
            {
                expiresIn: process.env.JWT_EXPIRES_IN || "1h",
            },
        );

        const { password: _pw, ...safeUser } = user;

        return res.status(200).json({
            success: true,
            message: "User authenticated",
            data: {
                token: token,
                token_expiry: new Date(Date.now() + 24 * 60 * 60 * 1000),
                // user: safeUser,
                // userId: user.id,
                role: safeUser.role,
                username: safeUser.username,
            },
        });
    } catch (error) {
        debug(error);
        // next(error);

        return res.status(500).json({
            success: false,
            message: "User authentication failed.",
        });
    }
};

export const logout = async (req, res) => {
    // Invalidate the token by removing it from storage
    // Optionally, implement server-side token blacklisting if needed

    return res.status(200).json({
        success: true,
        message: "User logged out successfully.",
    });
};

export async function getCurrentSession(req, res, next) {
    try {
        const userId = req.user?.id;

        const user = await authDao.getUserById(userId);

        // debug(user);
        return res.status(200).json({
            success: true,
            message: "User retrieved successfully",
            data: {
                // id: user.id,
                email: user.email,
                role: user.role,
                isVerified: user.isEmailVerified,
            },
            error: null,
        });
    } catch (error) {
        debug(error);
        next(error);
    }
}

/**
 * @desc Verify email address using token sent via email
 * @route GET /api/v1/auth/verify-email
 */
export const verifyEmail = async (req, res) => {
    try {
        const { token, email } = req.query;

        // Hash incoming plain token to compare against stored hash
        const hashedToken = crypto
            .createHash("sha256")
            .update(token)
            .digest("hex");

        const user = await prisma.user.findFirst({
            where: {
                email,
                emailVerificationToken: hashedToken,
                emailVerificationExpires: { gt: new Date() },
            },
        });

        if (!user) {
            return res.status(400).json({
                message: "Invalid or expired verification token.",
            });
        }

        // Update user status and clear tokens
        await prisma.user.update({
            where: { id: user.id },
            data: {
                verifiedAt: new Date(),
                isEmailVerified: true,
                emailVerificationToken: null,
                emailVerificationExpires: null,
            },
        });

        return res.status(200).json({
            message: "Email verified successfully. You can now log in.",
        });
    } catch (error) {
        debug(error);
        return res.status(500).json({
            message: "Failed to verify email.",
        });
    }
};

/**
 * @desc Resend verification email with rate-limiting check
 * @route POST /api/v1/auth/resend-verification
 */
export const resendVerificationEmail = async (req, res) => {
    try {
        const { email } = req.body;

        const user = await prisma.user.findUnique({ where: { email } });

        if (!user) {
            return res.status(404).json({ message: "User account not found." });
        }

        if (user.isEmailVerified) {
            return res
                .status(400)
                .json({ message: "This account is already verified." });
        }

        /*// Cooldown check (prevent spamming emails within 60 seconds)
    if (user.lastEmailSentAt) {
      const cooldownMs = 60 * 1000;
      const timeSinceLastEmail = Date.now() - new Date(user.lastEmailSentAt).getTime();

      if (timeSinceLastEmail < cooldownMs) {
        const secondsLeft = Math.ceil((cooldownMs - timeSinceLastEmail) / 1000);
        return res.status(429).json({
          message: `Please wait ${secondsLeft} seconds before requesting another email.`,
        });
      }
    }*/

        const duration = 24 * 60 * 60 * 1000; // 24 Hours
        const { plainToken, hashedToken } = generateSecureToken();
        const expiresAt = new Date(Date.now() + duration); // 24 Hours

        await prisma.user.update({
            where: { id: user.id },
            data: {
                emailVerificationToken: hashedToken,
                emailVerificationExpires: expiresAt,
                lastEmailSentAt: new Date(),
            },
        });

        // Send email asynchronously
        sendVerificationEmail(email, plainToken).catch((err) =>
            console.error("Failed to resend verification email:", err),
        );

        return res.status(200).json({
            message:
                "Verification email sent successfully. Please check your inbox.",
        });
    } catch (error) {
        debug(error);
        return res.status(500).json({
            message: "Failed to process request.",
        });
    }
};

const RESET_TOKEN_TTL_MS = 30 * 60 * 1000;

/**
 * @desc Email a password reset link; the response never reveals whether the account exists
 * @route POST /api/v1/auth/forgot-password
 */
export const requestPasswordReset = async (req, res) => {
    try {
        const { email } = req.body;

        const user = await prisma.user.findUnique({ where: { email } });

        if (user) {
            const { plainToken, hashedToken } = await generateSecureToken();

            await prisma.user.update({
                where: { id: user.id },
                data: {
                    passwordResetToken: hashedToken,
                    passwordResetExpires: new Date(
                        Date.now() + RESET_TOKEN_TTL_MS,
                    ),
                },
            });

            // Not awaited so known and unknown emails respond alike.
            sendPasswordResetEmail(email, plainToken).catch((err) => {
                debug("Error sending password reset email:", err);
            });
        }

        return res.status(200).json({
            success: true,
            message: "If an account exists, a reset link has been sent.",
        });
    } catch (error) {
        debug(error);
        return res.status(500).json({
            success: false,
            message: "Failed to process request.",
        });
    }
};

/**
 * @desc Set a new password with a valid, unexpired reset token (single use)
 * @route POST /api/v1/auth/reset-password
 */
export const confirmPasswordReset = async (req, res) => {
    try {
        const { email, token, password } = req.body;

        const hashedToken = crypto
            .createHash("sha256")
            .update(token)
            .digest("hex");
        const hashedPassword = await bcrypt.hash(password, 10);

        // Matching on token and expiry in the write itself makes the token single-use.
        const { count } = await prisma.user.updateMany({
            where: {
                email,
                passwordResetToken: hashedToken,
                passwordResetExpires: { gt: new Date() },
            },
            data: {
                password: hashedPassword,
                passwordResetToken: null,
                passwordResetExpires: null,
            },
        });

        if (count !== 1) {
            return res.status(400).json({
                success: false,
                message: "Invalid or expired reset token.",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Password reset successful. You can now log in.",
        });
    } catch (error) {
        debug(error);
        return res.status(500).json({
            success: false,
            message: "Failed to reset password.",
        });
    }
};

export const generateAccessToken = async (req, res) => {
    try {
        res.setHeader("Cache-Control", "no-store");
        const user = req.user;

        /*
        if (!user?.id) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized.",
            });
        } */

        const token = jwt.sign(
            {
                id: user.id,
                role: user.role,
                username: user.username,
            },
            process.env.JWT_SECRET,
            {
                expiresIn: "7d",
            },
        );

        return res.status(200).json({
            success: true,
            message: "Token generated successfully.",
            data: {
                token,
                expiresIn: "7d",
            },
        });
    } catch (error) {
        console.error("Token generation error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to generate token.",
        });
    }
};

export const getCurrentToken = async (req, res) => {
    try {
        res.setHeader("Cache-Control", "no-store");
        // Replace "access_token" with the actual name of your JWT cookie
        const token = req.cookies?.access_token;

        debug("Current token:", token);
        debug("Request cookies:", req.cookies);

        if (!token) {
            return res.status(404).json({
                success: false,
                message: "No active authentication token found.",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Authentication token retrieved successfully.",
            data: {
                token,
            },
        });
    } catch (error) {
        console.error("Get current token error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve authentication token.",
        });
    }
};

/*const token = jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "1d" },
); */
