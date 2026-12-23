import {prisma} from "../config/prisma.js";
import argon2 from "argon2";

const createAdmin = async () => {
    try {
        const passwordHash = await argon2.hash(
            "Admin123!",
            {
                type: argon2.argon2id,
            }
        );

        const admin = await prisma.admin.create({
            data: {
                fullName: "Admin",
                email: "admin@gmail.com",
                passwordHash,
            },
            select: {
                adminId: true,
                fullName: true,
                email: true,
                role: true,
                accountStatus: true,
            },
        });

        console.log("Administrator created successfully:", admin);

    } catch (error) {
        console.error("Failed to create administrator:", error);
    } finally {
        await prisma.$disconnect();
    }
};

createAdmin();