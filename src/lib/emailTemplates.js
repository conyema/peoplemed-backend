export function resetPasswordHtml(resetUrl, expiresMinutes) {
    return `
    <!doctype html>
    <html>
        <body style="font-family: system-ui, sans-serif; line-height: 1.5; color: #111;">
            <p>We received a request to reset your password.</p>
            <p><a href="${resetUrl}">Choose a new password</a></p>
            <p>This link expires in ${expiresMinutes} minutes. If you did not request it, you can ignore this email.</p>
            <p style="color:#666;font-size:14px;">If the button does not work, paste this URL into your browser:<br>${resetUrl}</p>
        </body>
    </html>`;
}

export function verifyEmailHtml(verifyUrl) {
    return `
    <!doctype html>
    <html>
        <body style="font-family: system-ui, sans-serif; line-height: 1.5; color: #111;">
            <h2>Welcome to Peoplemed!</h2>
            <p>Please click the button below to verify your email address. This link is valid for 24 hours.</p>
            <a href="${verifyUrl}" style="padding: 10px 20px; background-color: #0284c7; color: white; text-decoration: none; border-radius: 5px; display: inline-block;">Verify Email</a>
            <p>Or copy and paste this URL into your browser:</p>
            <p><a href="${verifyUrl}">${verifyUrl}</a></p>
        </body>
    </html>

    `;
}
