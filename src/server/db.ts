import "server-only";

import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { EnvHelper } from "@/utils/EnvHelper";

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
};

const getPrismaClient = (): PrismaClient => {
  const connectionString = EnvHelper.server.databaseUrl;
  const adapter = new PrismaPg({ connectionString });
  return new PrismaClient({ adapter });
};

export const db = globalForPrisma.prisma ?? getPrismaClient();

if (!EnvHelper.runtime.isProduction) {
  globalForPrisma.prisma = db;
}
