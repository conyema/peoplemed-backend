import { z } from "zod";
import Debug from "debug";

const debug = Debug("app:validator");

/**
 * Express middleware wrapper for Zod schemas
 * @param {Object} schema - Object containing Zod schemas for body, params, or query
 */
const validate = (schema) => (req, res, next) => {
    try {
        if (schema.body) {
            req.body = schema.body.parse(req.body);
        }
        if (schema.params) {
            req.params = schema.params.parse(req.params);
        }
        if (schema.query) {
            req.query = schema.query.parse(req.query);
        }

        next();
    } catch (error) {
        if (error instanceof z.ZodError) {
            const formattedErrors = error.issues.map((err) => ({
                field: err.path.join("."),
                message: err.message,
            }));

            return res.status(400).json({
                success: false,
                message: "Validation failed",
                errors: formattedErrors,
            });
        }

        debug(error);

        /*return res.status(500).json({
            success: false,
            //message: "Internal validation error",
            message: "Internal service error",
        });*/
        next();
    }
};

export default validate;
