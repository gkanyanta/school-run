import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient | undefined };

function createClient(): PrismaClient {
  const url = process.env.DATABASE_URL;

  if (url) {
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { neon } = require("@neondatabase/serverless");
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { PrismaNeon } = require("@prisma/adapter-neon");
      const sql = neon(url);
      const adapter = new PrismaNeon(sql);
      return new PrismaClient({ adapter } as never);
    } catch {
      // non-Neon Postgres URL (e.g. local pg) — use standard client
      return new PrismaClient({ log: ["error"] });
    }
  }

  return new PrismaClient({ log: ["error"] });
}

export const prisma = globalForPrisma.prisma ?? createClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
