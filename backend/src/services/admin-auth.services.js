import argon2  from "argon2";
import crypto from 'crypto';
import jwt from 'jsonwebtoken';

import { prisma } from '../config/prisma.js';
import { env } from '../config/env.js';
import { AppError } from "../utils/AppError.js";

export const loginAdmin = async ({email, password}) =>{
    const normalizedEmail = email.trim().toLowerCase();

    //find admin
    const admin = await prisma.admin.findUnique({
        where:{
            email: normalizedEmail,
        },
    });

    if(!admin){
        throw new AppError("Invalid email or password", 401);
    }

    //verify password
    const passwordValid = await argon2.verify(
        admin.passwordHash, 
        password,
    );

    if(!passwordValid){
        throw new AppError("Invalid password or email", 401);
    }

    if(admin.accountStatus !== "ACTIVE"){
        throw new AppError("Your account is inactive", 403);
    }

    //generate access token
    const accessToken = jwt.sign(
        {
            sub: admin.adminId,
            type: "admin",
            role: admin.role,
        },

        env.JWT_ACCESS_SECRET,
        {
            algorithm: "HS256",
            expiresIn: env.JWT_ACCESS_EXPIRES_IN,
        }
    );

    //generate refresh token
    const refreshToken = crypto.randomBytes(64).toString("hex");

    const tokenHash = crypto
        .createHash("sha256")
        .update(refreshToken)
        .digest("hex");
    
        const tokenFamily = crypto.randomUUID();

        const expiresAt = new Date(
            Date.now() + 
            env.JWT_REFRESH_EXPIRES_IN_DAYS * 24 * 60 * 60 * 1000
        );

        //persist in db
        await prisma.adminRefreshToken.create({
            data: {
               adminId: admin.adminId,
                tokenHash,
                tokenFamily,
                expiresAt,
            },
        });

        return {
            admin:{
                adminId: admin.adminId,
                fullName: admin.fullName,
                email: admin.email,
                role: admin.role,
            },
            accessToken,
            refreshToken,
        };
};

export const refreshAdminSession = async (refreshToken) => {
    if (!refreshToken) {
        throw new AppError("Refresh token is required", 401);
    }

    const tokenHash = crypto
        .createHash("sha256")
        .update(refreshToken)
        .digest("hex");

    // Generate the replacement refresh token.
    const newRefreshToken = crypto.randomBytes(64).toString("hex");

    const newTokenHash = crypto
        .createHash("sha256")
        .update(newRefreshToken)
        .digest("hex");

    const now = new Date();

    const newExpiresAt = new Date(
        now.getTime() +
        env.JWT_REFRESH_EXPIRES_IN_DAYS * 24 * 60 * 60 * 1000
    );

    const result = await prisma.$transaction(async (tx) => {
        const existingToken = await tx.adminRefreshToken.findUnique({
            where: { tokenHash },
            include: {
                admin: true,
            },
        });

        if (!existingToken) {
            return { error: "INVALID" };
        }

        // Detect reuse of a revoked refresh token.
        if (existingToken.revokedAt) {
            await tx.adminRefreshToken.updateMany({
                where: {
                    tokenFamily: existingToken.tokenFamily,
                    revokedAt: null,
                },
                data: {
                    revokedAt: now,
                },
            });

            return { error: "REUSE" };
        }

        if (existingToken.expiresAt <= now) {
            return { error: "EXPIRED" };
        }

        if (existingToken.admin.accountStatus !== "ACTIVE") {
            return { error: "INACTIVE" };
        }

        // Atomically revoke the existing token.
        const revoked = await tx.adminRefreshToken.updateMany({
            where: {
                refreshTokenId: existingToken.refreshTokenId,
                revokedAt: null,
                expiresAt: { gt: now },
            },
            data: {
                revokedAt: now,
            },
        });

        if (revoked.count !== 1) {
            await tx.adminRefreshToken.updateMany({
                where: {
                    tokenFamily: existingToken.tokenFamily,
                    revokedAt: null,
                },
                data: {
                    revokedAt: now,
                },
            });

            return { error: "REUSE" };
        }

        // Create the replacement token in the same family.
        await tx.adminRefreshToken.create({
            data: {
                adminId: existingToken.adminId,
                tokenHash: newTokenHash,
                tokenFamily: existingToken.tokenFamily,
                expiresAt: newExpiresAt,
            },
        });

        return {
            adminId: existingToken.adminId,
            role: existingToken.admin.role,
            refreshToken: newRefreshToken,
        };
    });

    if (result.error) {
        const errorMap = {
            INVALID: {
                message: "Invalid refresh token",
                status: 401,
            },
            REUSE: {
                message: "Refresh token reuse detected. Please log in again.",
                status: 401,
            },
            EXPIRED: {
                message: "Refresh token has expired",
                status: 401,
            },
            INACTIVE: {
                message: "Administrator account is not active",
                status: 403,
            },
        };

        const { message, status } = errorMap[result.error];

        throw new AppError(message, status);
    }

    // Generate a new administrator access token.
    const accessToken = jwt.sign(
        {
            sub: result.adminId,
            type: "admin",
            role: result.role,
        },
        env.JWT_ACCESS_SECRET,
        {
            algorithm: "HS256",
            expiresIn: env.JWT_ACCESS_EXPIRES_IN,
        }
    );

    return {
        accessToken,
        refreshToken: result.refreshToken,
    };
};

export const logoutAdmin = async (refreshToken) => {
    if(!refreshToken){
        return;
    }

    const tokenHash = crypto
        .createHash("sha256")
        .update(refreshToken)
        .digest("hex");

        await prisma.adminRefreshToken.updateMany({
            where: {
                tokenHash,
                revokedAt: null,
            },
            data: {
                revokedAt: new Date(),
            },  
        });
};