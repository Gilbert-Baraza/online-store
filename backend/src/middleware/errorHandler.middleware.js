import { ZodError } from 'zod';
import { Prisma } from '../generated/prisma/client.js';
import { env } from '../config/env.js';
import { logger } from '../lib/logger.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { AppError } from '../utils/AppError.js';

export const errorHandler = (err, req, res, next)=>{
    let error = err;

    //Handle Zod validation errors
    if (err instanceof ZodError) {
        const details = err.issues.map((issue) => ({
            field: issue.path.join("."),
            message: issue.message,
        }));

        return res.status(400).json({
            ...ApiResponse.error("Validation failed", 400),
            errors: details,
        });
    }

    //Handle Prisma known errors
    if(err instanceof Prisma.PrismaClientKnownRequestError){

        if(err.code ==="P2002"){
            error =  new AppError("A record with this value already exists", 409);
        }else if(err.code === "P2025"){
            error = new AppError("Required record was not found", 404);
        }else{
            error =  new AppError("Database operation failed", 400);
        }
    }

    // Handle Prisma database connection/initialization failures for /api/health
    if (err instanceof Prisma.PrismaClientInitializationError) {
        error = new AppError("Database service unavailable", 503);
    }

    //Handle unexpected errors
    const statusCode = error.statusCode || 500;

    if(statusCode >= 500){
        logger.error(
            {
                err: error,
                requestId: req.id
            },
            "Internal server error"
        );
    }else{
        logger.warn(
            {
                err: error, requestId: req.id
            },
            "Request failed"
        );
    }

    const message = error instanceof AppError || env.NODE_ENV !=="production"
            ? error.message
            :"Internal server error";
    
    return res.status(statusCode).json(
        ApiResponse.error(message, statusCode)
    ); 
};