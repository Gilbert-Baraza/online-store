import { AppError } from "../utils/AppError.js";
import { env } from "../config/env.js";

export const validateOrigin = (req, res, next) => {
    const origin = req.get("Origin");

    // Reject requests without an Origin header.
    if (!origin) {
        return next(
            new AppError("Request origin is required", 403)
        );
    }

    // Only allow requests from the configured frontend.
    if (origin !== env.FRONTEND_URL) {
        return next(
            new AppError("Request origin is not allowed", 403)
        );
    }

    next();
};