import { config as loadEnv } from "dotenv";

import { defineConfig } from "prisma/config";
import { EnvHelper } from "./src/utils/EnvHelper";

loadEnv({ path: ".env.local" });
loadEnv();

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: EnvHelper.server.databaseUrl,
  },
});
