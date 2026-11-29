import { PrismaClient } from "@prisma/client";

// Satu instance Prisma Client untuk seluruh aplikasi. Hanya dipakai di *.repository.ts (dan seed).
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
