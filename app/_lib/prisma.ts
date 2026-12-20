import type { PrismaClient } from "@/prisma/generated/client";
import { createPrismaClient } from "@/app/_lib/prisma-client";
import { appDatabaseUrl } from "@/scripts/app-role.mjs";

declare global {
  var cachedPrisma: PrismaClient;
}

/**
 * Com DATABASE_APP_PASSWORD (Vercel), o app conecta com o papel de permissões
 * mínimas, que só lê e grava dados. O build cria esse papel e roda migrations
 * e seed com o dono do banco. Sem a senha, usa a DATABASE_URL (local, testes).
 */
const createClient = () => {
  const url = appDatabaseUrl(process.env) ?? process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL não definida.");
  return createPrismaClient(url);
};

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
