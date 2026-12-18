import { execSync } from "node:child_process";

/**
 * Recria o banco de testes a partir das migrations antes da suíte.
 * O `prisma migrate reset` cria o banco se ele não existir.
 */
export default function setup() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl || !new URL(databaseUrl).pathname.endsWith("_test")) {
    throw new Error("global-setup: DATABASE_URL de teste inválida.");
  }

  execSync("npx prisma migrate reset --force --skip-seed --skip-generate", {
    env: { ...process.env, DATABASE_URL: databaseUrl },
    stdio: "pipe",
  });
}
