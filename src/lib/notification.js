import nodemailer from "nodemailer";
import sgMail from "@sendgrid/mail";
import {
    SESClient,
    SendEmailCommand,
    SendEmailCommandInput,
} from "@aws-sdk/client-ses";

class SendGridService {
    constructor() {
        sgMail.setApiKey(process.env.SENDGRID_API_KEY || "");
    }

    async sendEmail(options) {
        const msg = {
            to: options.to,
            from: "noreply@yourapp.com", // Must be verified in SendGrid
            subject: options.subject,
            text: options.text,
            html: options.html,
        };

        try {
            await sgMail.send(msg);
            console.log("Email sent successfully");
        } catch (error) {
            console.error("SendGrid error:", error.response?.body || error);
            throw error;
        }
    }

    // Using dynamic templates (recommended for production)
    async sendTemplatedEmail(options) {
        if (!options.templateId) {
            throw new Error("Template ID is required");
        }

        const msg = {
            to: options.to,
            from: "noreply@yourapp.com",
            templateId: options.templateId,
            dynamicTemplateData: options.dynamicTemplateData || {},
        };

        try {
            await sgMail.send(msg);
            console.log("Templated email sent successfully");
        } catch (error) {
            console.error("SendGrid error:", error.response?.body || error);
            throw error;
        }
    }
}

// Usage
const sendGridService = new SendGridService();

// Simple email
await sendGridService.sendEmail({
    to: "user@example.com",
    subject: "Order Confirmation",
    html: "<p>Your order has been confirmed!</p>",
});

// Using a template
await sendGridService.sendTemplatedEmail({
    to: "user@example.com",
    templateId: "d-1234567890abcdef",
    dynamicTemplateData: {
        userName: "John Doe",
        orderNumber: "12345",
    },
});

class EmailService {
    constructor() {
        // Create reusable transporter
        this.transporter = nodemailer.createTransport({
            host: "smtp.gmail.com",
            port: 587,
            secure: false, // true for 465, false for other ports
            auth: {
                user: process.env.EMAIL_USER,
                pass: process.env.EMAIL_PASSWORD, // Use app-specific password
            },
        });
    }

    async sendEmail(options) {
        try {
            const info = await this.transporter.sendMail({
                from: '"Your App" <noreply@yourapp.com>',
                to: options.to,
                subject: options.subject,
                text: options.text,
                html: options.html,
            });

            console.log("Message sent: %s", info.messageId);
        } catch (error) {
            console.error("Error sending email:", error);
            throw error;
        }
    }
}

// Usage
const emailService = new EmailService();
await emailService.sendEmail({
    to: "user@example.com",
    subject: "Welcome to Our App",
    html: "<h1>Welcome!</h1><p>Thanks for signing up.</p>",
});

class SESService {
    constructor() {
        this.client = new SESClient({
            region: process.env.AWS_REGION || "us-east-1",
            credentials: {
                accessKeyId: process.env.AWS_ACCESS_KEY_ID || "",
                secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || "",
            },
        });
        this.fromEmail = process.env.FROM_EMAIL || "noreply@yourapp.com";
    }

    async sendEmail(options) {
        const params = {
            Source: this.fromEmail,
            Destination: {
                ToAddresses: options.to,
            },
            Message: {
                Subject: {
                    Data: options.subject,
                    Charset: "UTF-8",
                },
                Body: {
                    Text: options.bodyText
                        ? {
                              Data: options.bodyText,
                              Charset: "UTF-8",
                          }
                        : undefined,
                    Html: options.bodyHtml
                        ? {
                              Data: options.bodyHtml,
                              Charset: "UTF-8",
                          }
                        : undefined,
                },
            },
            ReplyToAddresses: options.replyTo,
        };

        try {
            const command = new SendEmailCommand(params);
            const response = await this.client.send(command);
            console.log("Email sent successfully:", response.MessageId);
        } catch (error) {
            console.error("SES error:", error);
            throw error;
        }
    }

    // Batch sending for multiple recipients
    async sendBulkEmail(recipients, subject, bodyHtml) {
        const batchSize = 50; // SES limit
        const batches = [];

        for (let i = 0; i < recipients.length; i += batchSize) {
            batches.push(recipients.slice(i, i + batchSize));
        }

        for (const batch of batches) {
            await this.sendEmail({
                to: batch,
                subject,
                bodyHtml,
            });
        }
    }
}

// Usage
const sesService = new SESService();

await sesService.sendEmail({
    to: ["user@example.com"],
    subject: "Password Reset Request",
    bodyHtml: "<p>Click here to reset your password.</p>",
    replyTo: ["support@yourapp.com"],
});
