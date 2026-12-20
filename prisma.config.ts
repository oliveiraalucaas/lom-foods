import { defineConfig } from "prisma/config";

// O Prisma 7 não lê o .env sozinho. Variáveis já definidas (CI, Vercel,
// testes) têm prioridade sobre o arquivo.
try {
  process.loadEnvFile(".env");
} catch {
  // sem .env: segue com o ambiente atual
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx ./prisma/seed.ts",
  },
  datasource: {
    // Opcional para `prisma generate` (no `npm ci`), que não conecta no banco.
    url: process.env.DATABASE_URL ?? "",
    shadowDatabaseUrl: process.env.SHADOW_DATABASE_URL,
  },
});
