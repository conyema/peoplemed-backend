import jwt from "jsonwebtoken";
import crypto from "crypto";

const JWT_SECRET = process.env.JWT_SECRET;
const ISSUER = "peoplemed";
const AUDIENCE = "peoplemed-api";

/**
 * Generate a JWT token (B2B API key style) with standard claims.
 *
 * Standard claims included:
 * - sub  : subject (user / API key identifier)
 * - iat  : issued at (unix timestamp)
 * - exp  : expiration (via expiresIn option)
 * - iss  : issuer
 * - aud  : audience
 * - jti  : unique token ID (replay protection)
 * - role : caller role
 *
 * @param {Object} payload - Custom claims to embed
 * @param {Object} options - jwt.sign options
 * @returns {string} signed JWT
 */
export const generateJwtToken = (payload = {}, options = {}) => {
    // iss, aud and jti are set only through the sign options: jsonwebtoken
    // throws when a claim is in the payload and in the options.
    const { iss, aud, jti, ...claims } = payload;

    const tokenPayload = {
        sub: payload.sub || payload.id || crypto.randomBytes(16).toString("hex"),
        role: payload.role,
        ...claims,
    };

    return jwt.sign(tokenPayload, JWT_SECRET, {
        expiresIn: options.expiresIn || "1h",
        issuer: ISSUER,
        audience: AUDIENCE,
        jwtid: jti || crypto.randomBytes(16).toString("hex"),
        ...options,
    });
};

/**
 * Verify and decode a JWT token issued by generateJwtToken.
 * @param {string} token - signed JWT
 * @returns {Object} decoded payload
 */
export const verifyJwtToken = (token) => {
    return jwt.verify(token, JWT_SECRET, {
        issuer: ISSUER,
        audience: AUDIENCE,
    });
};
