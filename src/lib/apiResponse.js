export function sendSuccess(res, message, data = null, statusCode = 200) {
    const response = {
        success: true,
        message,
        data,
        error: null,
    };

    return res.status(statusCode).json(response);
}

export function sendError(res, statusCode, message, code, details = null) {
    const response = {
        success: false,
        message,
        data: null,
        error: {
            code,
            details,
        },
    };

    return res.status(statusCode).json(response);
}
