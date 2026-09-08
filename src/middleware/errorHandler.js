// const debug = require("debug")("app:error-handler");
import Debug from "debug";
import { success } from "zod";
const debug = Debug("app:error-handler");

export default errorHandler = (err, req, res, next) => {
    // debug(err.stack);
    // debug(err.message);
    debug(err);

    res.status(err.status || 500);
    res.json({
        // status: "error",
        success: false,
        message: "Internal server error",
        // error: "Internal server error",
    });
};
