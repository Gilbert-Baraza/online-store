import jwt from "jsonwebtoken";

import { prisma } from '../config/prisma.js';
import { env } from '../config/env.js';
import { AppError } from "../utils/AppError.js"; 


export const authenticateCustomer = async (req, res, next) => {
    const authHeader = req.headers.authorization;

    //check whether the header exist and and starts with 'Bearer '
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        throw new AppError("Authentication required", 401);
    }

    //extract access token from the header
    const accessToken = authHeader.split(" ")[1];

    let decoded;

    //check that the access token has not been tempered with or expired
    try {
        decoded = jwt.verify(accessToken, env.JWT_ACCESS_SECRET, {algorithms: ["HS256"],});
    } catch {
        throw new AppError("Invalid or expired access token", 401);
    }

    if (
        decoded.type !== "access" ||
        typeof decoded.sub !== "string" ||
        !decoded.iat ||
        !decoded.exp
    ) {
        throw new AppError("Invalid access token", 401);
    }
    
    const customer = await prisma.customer.findUnique({
        where: { customerId: decoded.sub },
        select: {
            customerId: true,
            name: true,
            email: true,
            phone: true,
            emailVerified: true,
            accountStatus: true,
        },
    });

    if (!customer) {
        throw new AppError("Customer account not found", 401);
    }

    if (customer.accountStatus !== "ACTIVE") {
        throw new AppError("Your account is not active", 403);
    }

    //attach authentic customer object to the req object
    req.customer = customer;
    next();
};
