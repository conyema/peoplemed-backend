import nodemailer from "nodemailer";
import crypto from "crypto";
import dotenv from "dotenv";

// Ensures environment variables are loaded if mailer is imported standalone
dotenv.config();

import { resetPasswordHtml, verifyEmailHtml } from "./emailTemplates.js";

const isSecure = Number(process.env.SMTP_PORT) === 465;

export const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 465,
    secure: isSecure, // true for 465, false for 587
    auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
    },
    // Handles self-signed certificates on cPanel/cpanel-hosted webmail servers if needed
    tls: {
        rejectUnauthorized: false,
    },
});

export const sendVerificationEmail = async (email, plainToken) => {
    const verifyUrl = `${process.env.CLIENT_BASE_URL}/verify-email?token=${plainToken}&email=${encodeURIComponent(email)}`;

    return transporter.sendMail({
        from: `"Peoplemed Team" <${process.env.SMTP_FROM_EMAIL}>`,
        replyTo: "support@peoplemed.ng", // Directs user replies to support
        to: email,
        subject: "Verify Your Email - Peoplemed",
        html: verifyEmailHtml(verifyUrl),
    });
};

export const sendPasswordResetEmail = async (email, plainToken) => {
    const resetUrl = `${process.env.CLIENT_BASE_URL}/reset-password?token=${plainToken}&email=${encodeURIComponent(email)}`;

    return transporter.sendMail({
        from: `"Peoplemed Team" <${process.env.SMTP_FROM_EMAIL}>`,
        replyTo: "support@peoplemed.ng",
        to: email,
        subject: "Reset Your Password - Peoplemed",
        html: resetPasswordHtml(resetUrl, 30),
    });
};
