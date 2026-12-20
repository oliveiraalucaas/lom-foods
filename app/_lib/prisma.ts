import { PrismaClient } from "@prisma/client";
import { appDatabaseUrl } from "@/scripts/app-role.mjs";

declare global {
  var cachedPrisma: PrismaClient;
}

/**
 * Com DATABASE_APP_PASSWORD (Vercel), o app conecta com o papel de permissões
 * mínimas, que só lê e grava dados. O build cria esse papel e roda migrations
 * e seed com o dono do banco. Sem a senha, usa a DATABASE_URL (local, testes).
 */
const createClient = () =>
  new PrismaClient({
    datasourceUrl: appDatabaseUrl(process.env),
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
