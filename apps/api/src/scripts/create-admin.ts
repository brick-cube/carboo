
import "dotenv/config";

import { prisma } from "../config/database.js";
import { UserRole, UserStatus } from "../generated/prisma/client.js";
import { hashPassword } from "../common/utils/password.js";

async function main() {
    const name = process.env.ADMIN_NAME?.trim();
    const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const password = process.env.ADMIN_PASSWORD;

    if (!name || !email || !email.includes("@")) {
        throw new Error(
            "Set valid ADMIN_NAME and ADMIN_EMAIL environment variables.",
        );
    }

    if (!password || password.length < 12) {
        throw new Error(
            "Set ADMIN_PASSWORD with at least 12 characters.",
        );
    }

    const existing = await prisma.user.findUnique({
        where: { email },
        select: { id: true },
    });

    if (existing) {
        throw new Error(
            "An account with this email already exists. No changes were made.",
        );
    }

    // Hash password using Argon2id.
    const passwordHash = await hashPassword(password);

    const admin = await prisma.user.create({
        data: {
            name,
            email,
            passwordHash,
            role: UserRole.ADMIN,
            status: UserStatus.ACTIVE,
        },
        select: {
            id: true,
            name: true,
            email: true,
            role: true,
            status: true,
        },
    });

    console.log("\nAdmin account created successfully.\n");
    console.log(admin);
    console.log("\nPassword was securely hashed using Argon2id.");
}

main()
    .catch((error) => {
        console.error("Admin provisioning failed:", error);
        process.exitCode = 1;
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
