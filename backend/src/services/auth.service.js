import argon2 from 'argon2';
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken'

import { prisma } from '../config/prisma.js';
import { AppError } from '../utils/AppError.js';
import { env } from '../config/env.js';


export const registerCustomer = async ({ name, email, phone, password }) => {
    const normalizedEmail = email.toLowerCase().trim();
    const normalizedPhone = phone ? phone.trim() : null;

    // Hash password using Argon2id
    const passwordHash = await argon2.hash(password, {
        type: argon2.argon2id,
    });

    // Generate a secure email verification token
    const verificationToken = crypto.randomBytes(32).toString("hex");

    // Store only the SHA-256 hash of the token
    const tokenHash = crypto
        .createHash("sha256")
        .update(verificationToken)
        .digest("hex");

    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

    try {
        const customer = await prisma.customer.create({
            data: {
                name: name.trim(),
                email: normalizedEmail,
                phone: normalizedPhone,

                authenticationIdentities: {
                    create: {
                        provider: "EMAIL",
                        providerUserId: normalizedEmail,
                        passwordHash,
                    },
                },
                verificationTokens: { 
                    create: {
                        tokenHash,
                        expiresAt,
                    },
                },
            },
            select: {
                customerId: true,
                name: true,
                email: true,
                phone: true,
                emailVerified: true, 
                accountStatus: true, 
                createdAt: true,
            },
        });

        return {
            customer,
            verificationToken,
        };
    } catch (error) {
        if (error.code === "P2002") {
            const target = error.meta?.target || [];
            if (target.includes("phone")) {
                throw new AppError("An account with this phone number already exists", 409);
            }
            throw new AppError("An account with this email already exists", 409);
        }
        throw error;
    }
};

export const loginCustomer = async ({email, password})=>{
    const normalizedEmail = email.toLowerCase().trim();

    const customer = await prisma.customer.findUnique({
        where: {
            email: normalizedEmail
        },
        include: {
            authenticationIdentities: {
                where: {
                    provider: "EMAIL",
                },
            },
        },
    });
    const authentication = customer?.authenticationIdentities[0];
    if( !authentication?.passwordHash){
        throw new AppError("Invalid email or password", 401)
    }

    const passwordMatches = await argon2.verify(authentication.passwordHash, password);

    if(!passwordMatches){
        throw new AppError("Invalid email or password", 401);
    }

    if(customer.accountStatus !== "ACTIVE"){
        throw new AppError("Your account is not active", 403);
    }

    //generate short-lived access token
    const accessToken = jwt.sign({sub:customer.customerId, type:"access",},env.JWT_ACCESS_SECRET,{expiresIn: env.JWT_ACCESS_EXPIRES_IN,});

    //generate refresh token
    const refreshToken = crypto.randomBytes(64).toString("hex");

    const tokenHash = crypto.createHash("sha256").update(refreshToken).digest("hex");

    const tokenFamily = crypto.randomUUID();

    const expiresAt = new Date( Date.now() + env.JWT_REFRESH_EXPIRES_IN_DAYS * 24 * 60 * 60 * 1000);

    await prisma.refreshToken.create({
        data:{
            customerId: customer.customerId,
            tokenHash,
            tokenFamily,
            expiresAt,
        },
    });

    return {
        customer:{
            customerId: customer.customerId,
            name: customer.name,
            email: customer.email,
            phone: customer.phone,
            emailVerified: customer.emailVerified,
        },
        accessToken,
        refreshToken,
    };
}
