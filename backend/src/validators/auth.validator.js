import { email, z } from 'zod';

export const registerSchema = z.object({
    body: z.object({
        name: z.string({error: "Name is required"}).trim().min(2, "Name must be at least 2 characters").max(100, "Name must not exceed 100 characters"),

        email: z.string({error: "Email is required"}).trim().email("Please provide a valid email address").max(255, "Email must not exceed 255 characters"),

        phone: z.string().trim().max(15,"Phone number must not exceed 30 characters").regex(/^\+?[0-9\s\-()]{7,30}$/, "Please provide a valid phone number").optional().or(z.literal("").transform(() => undefined)),

        password: z.string({ error: "Password is required" }).min(8, "Password must be at least 8 characters").max(128, "Password must not exceed 128 characters"),

        password_confirmation: z.string({ error: "Password confirmation is required" }).min(8, "Password must be at least 8 characters").max(128, "Password must not exceed 128 characters"),
    }),
});

export const loginSchema = z.object({
    body: z.object({
        email: z.string({error: "Email is required"}).trim().email().max(255),
        password: z.string({error: "Password is required"}).min(1).max(128),
    }),
});

export const verifyEmailSchema = z.object({
    body: z.object({
        token: z.string().min(1, "Verification token is required"),
    }),
});

export const resendVerificationSchema = z.object({
    body: z.object({
        email: z.string({error: "Email is required"}).trim().email().max(255),
    }),   
});

export const googleAuthSchema = z.object({
    body: z.object({
        idToken: z.string().min(1, "Google ID token is required"),

    }),
});

export const forgotPasswordSchema = z.object({
    body: z.object({
        email: z.string({error: "Email is required"}).trim().email().max(255),
    }),
});

export const resetPasswordSchema = z.object({
    body: z.object({
        token: z.string().min(1, "Reset token is required"),
        password: z
            .string()
            .min(8, "Password must contain at least 8 characters")
            .max(128),
    }),
});

