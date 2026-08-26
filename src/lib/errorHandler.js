const debug = require("debug")("app:error-handler");

export default errorHandler = (err, req, res, next) => {
    // debug(err.stack);
    debug("Error: %o", err);

    res.status(err.status || 500);
    res.json({
        status: "error",
        error: "Internal server error",
    });
};
