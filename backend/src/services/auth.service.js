import argon2 from 'argon2';
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken'
import { OAuth2Client } from "google-auth-library";

import { prisma } from '../config/prisma.js';
import { AppError } from '../utils/AppError.js';
import { env } from '../config/env.js';
import { sendVerificationEmail, sendPasswordResetEmail} from './email.service.js';
import { logger } from '../lib/logger.js';

//Initialize google client
const googleClient = new OAuth2Client(env.GOOGLE_CLIENT_ID);

//cutomer registration
export const registerCustomer = async ({
    name, 
    email, 
    phone,
    password, 
    password_confirmation
    }) => {
    const normalizedEmail = email.toLowerCase().trim();
    const normalizedPhone = phone ? phone.trim() : null;

    if(password !== password_confirmation){
        throw new AppError(
            "Password does not match",
            400
        );
    }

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

        let verificationEmailSent = true;
        try {
            await sendVerificationEmail(customer.email, verificationToken)
        } catch (emailError) {
            verificationEmailSent = false;
            logger.error(
                { err: emailError, customerId: customer.customerId },
                "Failed to send verification email during registration"
            );
        }

        return {
            customer,
            verificationEmailSent
        };
    } catch (error) {
        if (error.code === "P2002") {
            const target = error.meta?.target || [];
            if (target.includes("phone")) {
                throw new AppError("An account with this phone number already exists", 409);
            }
            throw new AppError("An account with this email or phone already exists", 409);
        }
        throw error;
    }
};

// Pre-compute a dummy Argon2id hash once when the module loads
// so every failed login executes the same CPU-intensive verification.
const DUMMY_PASSWORD_HASH = await argon2.hash("dummy-password-for-timing-protection", {
    type: argon2.argon2id,
});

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
    const hashToVerify = authentication?.passwordHash || DUMMY_PASSWORD_HASH;
    const passwordMatches = await argon2.verify(hashToVerify, password);

    if( !authentication?.passwordHash || !passwordMatches){
        throw new AppError("Invalid email or password", 401)
    }

    if(customer.accountStatus !== "ACTIVE"){
        throw new AppError("Your account is not active", 403);
    }

    return createCustomerSession(customer.customerId);
}

export const refreshCustomerSession = async (refreshToken) => {
    if (!refreshToken) {
        throw new AppError("Refresh token is required", 401);
    }

    const tokenHash = crypto
        .createHash("sha256")
        .update(refreshToken)
        .digest("hex");

    // Generate the replacement token.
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
        const existingToken = await tx.refreshToken.findUnique({
            where: { tokenHash },
            include: {
                customer: true,
            },
        });

        if (!existingToken) {
            return { error: "INVALID" };
        }

        // Detect reuse of a previously revoked refresh token.
        if (existingToken.revokedAt) {
            await tx.refreshToken.updateMany({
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

        if (existingToken.customer.accountStatus !== "ACTIVE") {
            return { error: "INACTIVE" };
        }

        // Atomically revoke the old token.
        const revoked = await tx.refreshToken.updateMany({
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
            await tx.refreshToken.updateMany({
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

        // Create a replacement token in the same session family.
        await tx.refreshToken.create({
            data: {
                customerId: existingToken.customerId,
                tokenHash: newTokenHash,
                tokenFamily: existingToken.tokenFamily,
                expiresAt: newExpiresAt,
            },
        });

        return {
            customerId: existingToken.customerId,
            refreshToken: newRefreshToken,
        };
    });

    if (result.error) {
        const errorMap = {
            INVALID: { message: "Invalid refresh token", status: 401 },
            REUSE: { message: "Refresh token reuse detected. Please log in again.", status: 401 },
            EXPIRED: { message: "Refresh token has expired", status: 401 },
            INACTIVE: { message: "Your account is not active", status: 403 },
        };

        const { message, status } = errorMap[result.error];
        throw new AppError(message, status);
    }

    // Issue a new short-lived access token.
    const accessToken = jwt.sign(
        {
            sub: result.customerId,
            type: "access",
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

export const logoutCustomer = async (refreshToken) =>{
    if(!refreshToken) return;

    const tokenHash = crypto.createHash("SHA256").update(refreshToken).digest("hex")

    await prisma.refreshToken.updateMany({
        where: {
            tokenHash,
            revokedAt: null,
        },
        data: {
            revokedAt: new Date(),
        }
    });
}


export const verifyCustomerEmail  = async (token) => {
    if (!token) {
        throw new AppError("Verification token is required", 400);
    }

    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
    const now = new Date();

    return prisma.$transaction(async (tx) => {
        // Find verification token and its associated customer
        const verificationToken = await tx.emailVerificationToken.findUnique({
            where: {
                tokenHash,
            },
            include: {
                customer: true,
            },
        });

        if (!verificationToken) {
            throw new AppError("Invalid verification token", 400);
        }

        if (verificationToken.usedAt) {
            throw new AppError("Verification token has already been used", 400);
        }

        if (verificationToken.expiresAt <= now) {
            throw new AppError("Verification token has expired", 400);
        }

        if (verificationToken.customer.emailVerified) {
            throw new AppError("Email is already verified", 400);
        }

        // Atomically consume the token to prevent concurrent double-verification
        const consumed = await tx.emailVerificationToken.updateMany({
            where: {
                tokenId: verificationToken.tokenId,
                usedAt: null,
                expiresAt: { gt: now },
            },
            data: {
                usedAt: now,
            },
        });

        if (consumed.count !== 1) {
            throw new AppError("Verification token is invalid or has expired", 400);
        }

        // Mark the customer's email as verified
        const customer = await tx.customer.update({
            where: {
                customerId: verificationToken.customerId,
            },
            data: {
                emailVerified: true,
            },
            select: {
                customerId: true,
                name: true,
                email: true,
                emailVerified: true,
            },
        });

        return customer;
    });
};

export const resendCustomerVerification = async (email) => {
    const normalizedEmail = email.trim().toLowerCase();

    const customer = await prisma.customer.findUnique({
        where: {
            email: normalizedEmail,
        },
        select: {
            customerId: true,
            email: true,
            emailVerified: true,
            accountStatus: true,
        },
    });

    if (!customer || customer.emailVerified || customer.accountStatus !== "ACTIVE") {
        return;
    }

    const verificationToken = crypto.randomBytes(32).toString("hex");
    const tokenHash = crypto.createHash("sha256").update(verificationToken).digest("hex");
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 24 * 60 * 60 * 1000);

    await prisma.$transaction(async (tx) => {
        // Invalidate any previous unused verification tokens
        await tx.emailVerificationToken.updateMany({
            where: {
                customerId: customer.customerId,
                usedAt: null,
            },
            data: {
                usedAt: now,
            },
        });

        // Create a new verification token
        await tx.emailVerificationToken.create({
            data: {
                customerId: customer.customerId,
                tokenHash,
                expiresAt,
            },
        });
    });

    try {
        await sendVerificationEmail(customer.email, verificationToken);
    } catch (emailError) {
        logger.error(
            { err: emailError, customerId: customer.customerId },
            "Failed to resend verification email"
        );
    }
};


export const createCustomerSession = async (customerId)=>{
    const accessToken = jwt.sign({
        sub: customerId,
        type: "access",
        },
        env.JWT_ACCESS_SECRET,
        {
            algorithm: "HS256",
            expiresIn: env.JWT_ACCESS_EXPIRES_IN,
        }
    );

    const refreshToken = crypto.randomBytes(64).toString("hex");
    
    const tokenHash = crypto.createHash("SHA256").update(refreshToken).digest("hex");
    const tokenFamily = crypto.randomUUID();

    const expiresAt = new Date( Date.now() + env.JWT_REFRESH_EXPIRES_IN_DAYS * 24 * 60 * 60 * 1000);
    
    await prisma.refreshToken.create({
        data: {
            customerId,
            tokenHash,
            tokenFamily,
            expiresAt,
        },
    });

    return { accessToken, refreshToken };
};

const verifyGoogleToken = async (idToken)=>{
    let payload;
    try {
        const ticket = await googleClient.verifyIdToken({
            idToken,
            audience: env.GOOGLE_CLIENT_ID
        })

        payload = ticket.getPayload();
    } catch (error) {
        throw new AppError("Invalid Google authentication token", 401);
    }

    if(
        !payload || 
        !payload.sub || 
        !payload.email || 
        payload.email_verified !==true
        ){
            throw new AppError("Google account information is invalid", 401);
        }
    return payload
}

export const authenticateWithGoogle = async (idToken) =>{

    const payload = await verifyGoogleToken(idToken)
    const googleId = payload.sub;
    const email = payload.email.trim().toLowerCase();
    const name = payload.name?.trim() || email.split("@")[0];

    //check whether this google identity already exist
    const existingIdentity = await prisma.customerAuthentication.findUnique({
        where: {
            provider_providerUserId:{
                provider: "GOOGLE",
                providerUserId: googleId,
            },
        },
        include: {
            customer: true
        },
    });

    if(existingIdentity){
        const customer = existingIdentity.customer;

        if(customer.accountStatus !== "ACTIVE"){
            throw new AppError("Your account is not active",403)
        }

        const session = await createCustomerSession(customer.customerId);
        return {
            customer: {
                customerId: customer.customerId,
                name: customer.name,
                email: customer.email,
                emailVerified: customer.emailVerified,
            },
            ...session,
        };
    }

    //prevent automatic linking based only on matching email
    const existingCustomer = await prisma.customer.findUnique({
        where: {email},
    });

    if(existingCustomer){
        throw new AppError(
            "An account with this email already exist. Please sign in using your existing auhtentication method and link Google from your account.",
            409 
        )
    }

    //create a new customer and google authentication identity
    const customer = await prisma.customer.create({
        data: {
            name,
            email,
            emailVerified: true,
            authenticationIdentities: {
                create: {
                    provider: "GOOGLE",
                    providerUserId: googleId,
                },
            },
        },
        select: {
            customerId: true,
            name: true,
            email: true,
            emailVerified: true,
            accountStatus: true,
        },
    });

    const session = await createCustomerSession(customer.customerId);

    return {
        customer,
        ...session,
    };
};

export const linkGoogleAccount = async (customerId, idToken) =>{
    const payload = await verifyGoogleToken(idToken);
    const googleId = payload.sub;

    try {
        return await prisma.$transaction( async (tx) =>{
            //confirm authenticated customer exist and active
            const customer = await tx.customer.findUnique({
                where: {
                    customerId
                },
                select:{
                    customerId: true,
                    accountStatus: true,
                },
            });

            if(!customer){
                throw new AppError("Custmer account not found",404);
            }

            if(customer.accountStatus !== "ACTIVE"){
                throw new AppError("Your accoutnt is not active",403);
            }

            //check whether this account is already linked
            const existingGoogleIdentity = 
                await tx.customerAuthentication.findUnique({
                    where: {
                        provider_providerUserId: {
                            provider: "GOOGLE",
                            providerUserId: googleId,
                        },
                    },
                });
            if(existingGoogleIdentity){
                if(existingGoogleIdentity.customerId === customerId){
                    return {
                        alreadyLinked: true
                    }
                }
                throw new AppError(
                    "This Google account is already linked to another customer",
                    409
                );
            }
            //check whether the customer already has a Google identity.
            const customerGoogleIdentity = 
                await tx.customerAuthentication.findUnique({
                    where: {
                        customerId_provider: {
                            customerId,
                            provider: "GOOGLE",
                        },
                    },
                });
            if(customerGoogleIdentity){
                throw new AppError(
                    "A Google account is already linked to this customer",
                    409
                );
            }

            //link the verified Google identity
            await tx.customerAuthentication.create({
                data: {
                    customerId,
                    provider: "GOOGLE",
                    providerUserId: googleId,
                },
            });
        });
    } catch (error) {
        if(error.code === "p2002"){
            throw new AppError(
                "This Google account is already linked to an account",
                409
            );
        }
        throw error
    };
}

export const requestPasswordReset = async (email) =>{
    const normalizedEmail = email.trim().toLowerCase();

    const customer = await prisma.customer.findUnique({
        where:{
            email: normalizedEmail,
        },
        select: {
            customerId: true,
            email: true,
            authenticationIdentities:{
                where: {
                    provider: "EMAIL",
                },
                select: {
                    authId: true,
                },
            },
        },
    });

    if(!customer || customer.authenticationIdentities.length === 0){
        return;
    }

    const resetToken = crypto.randomBytes(32).toString("hex");

    const tokenHash = crypto.createHash("SHA256").update(resetToken).digest("hex");

    const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

    await prisma.$transaction(async (tx) =>{
        //Invalidate previous unused password reset tokens
        await tx.passwordResetToken.updateMany({
            where:{
                customerId: customer.customerId,
                usedAt: null,
            },
            data: {
                usedAt: new Date(),
            },
        });

        //store the new hash token
        await tx.passwordResetToken.create({
            data: {
                customerId: customer.customerId,
                tokenHash,
                expiresAt,
            },
        });
    });

    //send the email after the database transaction commits,
    await sendPasswordResetEmail(customer.email, resetToken);
};

export const resetCustomerPassword =  async (token, newPassword) =>{
    const tokenHash = crypto.createHash("SHA256").update(token).digest("hex");

    //hash the new password 
    const passwordHash = await argon2.hash(newPassword);
    const now = new Date();

    await prisma.$transaction(async (tx) =>{
        const resetToken = await tx.passwordResetToken.findUnique({
            where: {
                tokenHash,
            },
        });

        if(!resetToken){
            throw new AppError("Invalid or expired password reset token", 400);
        }

        if(resetToken.usedAt || resetToken.expiresAt <=now){
            throw new AppError("Invalid or expired password rest token", 400);
        }

         // Atomically consume the reset token.
        const consumed = await tx.passwordResetToken.updateMany({
        where: {
            resetTokenId: resetToken.resetTokenId,
            usedAt: null,
            expiresAt: {
            gt: now,
            },
        },
        data: {
            usedAt: now,
        },
        });

        if (consumed.count !== 1) {
            throw new AppError("Invalid or expired password reset token", 400);
        }

        // Update the customer's EMAIL authentication credential.
        const updatedCredential = await tx.customerAuthentication.updateMany({
            where: {
                customerId: resetToken.customerId,
                provider: "EMAIL",
            },
            data: {
                passwordHash,
            },
        });

        if (updatedCredential.count !== 1) {
            throw new AppError("Email authentication credential not found", 400);
        }

        // Revoke all active refresh tokens for this customer.
        await tx.refreshToken.updateMany({
            where: {
                customerId: resetToken.customerId,
                revokedAt: null,
            },
            data: {
                revokedAt: now,
            },
        });

        // Invalidate any other outstanding password reset tokens.
        await tx.passwordResetToken.updateMany({
            where: {
                customerId: resetToken.customerId,
                usedAt: null,
            },
            data: {
                usedAt: now,
            },
        });
    });
};

