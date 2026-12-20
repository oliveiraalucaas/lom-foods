import { PrismaClient } from "@prisma/client";

declare global {
  var cachedPrisma: PrismaClient;
}

/**
 * Em produção, o app conecta com um papel de permissões mínimas
 * (DATABASE_APP_URL: só ler e gravar dados). Migrations e seed usam o dono do
 * banco no build. Sem DATABASE_APP_URL, usa DATABASE_URL (local, testes,
 * previews).
 */
const createClient = () =>
  new PrismaClient({
    datasourceUrl: process.env.DATABASE_APP_URL || undefined,
  });

let prisma: PrismaClient;
if (process.env.NODE_ENV === "production") {
  prisma = createClient();
} else {
  if (!global.cachedPrisma) {
    global.cachedPrisma = createClient();
  }
  prisma = global.cachedPrisma;
}

export const db = prisma;
