import { email, z } from "zod"

export const adminLoginSchema = z.object({
    body: z.object({
        email: z.string({error: "Email is required"}).trim().email().max(255),
        password: z.string({error:"Password is required"}).min(1).max(128),
    }),
});

