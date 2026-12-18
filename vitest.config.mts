import { loadEnv } from "vite";
import { defineConfig } from "vitest/config";
import { getTestDatabaseUrl } from "./tests/test-database-url.mts";

const fileEnv = loadEnv("test", process.cwd(), "");
const testDatabaseUrl = getTestDatabaseUrl({ ...fileEnv, ...process.env });

// Exporta antes do globalSetup rodar, para ele usar o banco de testes.
process.env.DATABASE_URL = testDatabaseUrl;

export default defineConfig({
  resolve: {
    alias: { "@": import.meta.dirname },
  },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    globalSetup: ["tests/global-setup.ts"],
    env: { DATABASE_URL: testDatabaseUrl },
    // Os testes de integração compartilham o mesmo banco.
    fileParallelism: false,
  },
});
