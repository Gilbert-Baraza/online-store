import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
    NODE_ENV: z
    .enum(["development","production","test"])
    .default("development"),

    PORT: z.coerce.number().int().positive().default(3000),

    DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),

    FRONTEND_URL: z.string().url().default("http://localhost:5173"),

});

const result = envSchema.safeParse(process.env);

if(!result.success){
    console.error("Invalid configurations");
    console.error(result.error.flatten().fieldErrors);
    process.exit(1);
}

export const env = result.data;