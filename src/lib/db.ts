import "server-only";

import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "@/generated/prisma/client";

function createPrismaClient() {
  // Konekcija se otvara tek pri prvom upitu, pa `next build` radi i bez DATABASE_URL.
  if (!process.env.DATABASE_URL && process.env.NEXT_PHASE !== "phase-production-build") {
    console.warn("[db] DATABASE_URL nije postavljen – upiti u bazu neće raditi.");
  }
  const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
  return new PrismaClient({ adapter });
}

// Jedan klijent po procesu; u razvoju preživljava hot reload.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const db = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = db;
}
