import prisma from "../../lib/prisma";
import debug from "debug";

/**
 * GET /health
 * Returns a JSON payload with server and database status.
 */
export const healthCheck = async (req, res) => {
    try {
        await prisma.$queryRaw`SELECT 1`;
        res.status(200).json({
            status: "ok",
            database: "connected",
            timestamp: new Date().toISOString(),
        });
    } catch (error) {
        // console.log(error);
        debug("Health Check Error: %o", error);

        res.status(503).json({
            status: "error",
            database: "disconnected",
            // message: error.message,
            timestamp: new Date().toISOString(),
        });
    }
};
