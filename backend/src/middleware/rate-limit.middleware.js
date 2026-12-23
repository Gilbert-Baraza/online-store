import { rateLimit } from 'express-rate-limit';
import { ApiResponse } from '../utils/ApiResponse.js';

const createRateLimiter = (windowMs, limit, message)=>{
    return rateLimit({
        windowMs,
        limit,
        standardHeaders:  "draft-8",
        legacyHeaders: false,

        handler: (req, res)=>{
            res.status(429).json(
                ApiResponse.error(message, 429)
            );
        },
    });
};

//general auth limiter
export const authRateLimiter = createRateLimiter(
    15 * 60 * 1000,
    20,
    "Too many authentication requests. Please try again later.",
    { skipSuccessfulRequests: true }
);

//more restrictive for login
export const loginRateLimiter = createRateLimiter(
    15 * 60 * 1000,
    10,
    "Too many login attempts. Please try again later."
);

//protection against email abuse
export const emailRateLimiter = createRateLimiter(
    60 * 60 * 1000,
    5,
    "Too many email requests. Please try again later."
);
