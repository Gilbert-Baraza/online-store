import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
    NODE_ENV: z
    .enum(["development","production","test"])
    .default("development"),

    PORT: z.coerce.number().int().positive().default(3000),

    DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),

    FRONTEND_URL: z.string().url().default("http://localhost:5173"),

    JWT_ACCESS_SECRET: z.string().min(32),

    JWT_ACCESS_EXPIRES_IN: z.string().default("15m"),

    JWT_REFRESH_EXPIRES_IN_DAYS: z.coerce.number().int().positive().default(7),
    
    GOOGLE_CLIENT_ID: z.string().min(1),

    SMTP_HOST: z.string().min(1),
    SMTP_PORT: z.coerce.number().int().positive(),
    SMTP_SECURE: z
    .enum(["true", "false"])
    .default("false")
    .transform((val) => val === "true"),
    SMTP_USER: z.string().min(1),
    SMTP_PASSWORD: z.string().min(1),
    EMAIL_FROM: z.string().email(),
});

const result = envSchema.safeParse(process.env);

if(!result.success){
    console.error("Invalid configurations");
    console.error(result.error.flatten().fieldErrors);
    process.exit(1);
}

export const env = result.data;