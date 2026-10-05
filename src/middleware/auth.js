import jwt from "jsonwebtoken";
import Debug from "debug";

const debug = Debug("app:authentication");

/**
 *  Verify user authentication with JWT
 */
export const authJWT = (req, res, next) => {
    const authHeader = req.headers.authorization;
    const authSecret = process.env.JWT_SECRET || "secret";

    // Return early if not authenticated
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({
            status: "error",
            message: "Access Denied. No token provided.",
        });
    }

    try {
        const token = authHeader.split(" ")[1];
        const decodedUser = jwt.verify(token, authSecret);

        req.user = decodedUser;
        next();
    } catch (error) {
        debug(error);

        res.status(401).json({
            status: "error",
            message: `Invalid or expired token`,
        });
    }
};

/**
 *  Restrict access to one or more defined roles.
 *  Must be used after `authenticate`.
 */
export const authorize = (...allowRoles) => {
    return (req, res, next) => {
        /*if (!req.user) {
      return res.status(401).json({
        status: "error",
        message: "User not signed in"
      });
    } */

        if (!allowRoles.includes(req.user.role)) {
            return res.status(403).json({
                status: "error",
                error: "Forbidden: insufficient permissions",
            });
        }
        next();
    };
};

export const requireEmailVerification = (req, res, next) => {
    if (!req.user?.isEmailVerified) {
        return res.status(403).json({
            message:
                "Access denied. Please verify your email address to perform this action.",
        });
    }
    next();
};
