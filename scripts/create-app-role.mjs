/**
 * Cria (ou rotaciona a senha de) o papel do app no banco apontado por
 * DATABASE_URL_UNPOOLED (dono) e escreve no stdout a URL com pool para o
 * app usar. O stdout deve ir direto para o destino (ex.: `vercel env add`),
 * nunca para a tela.
 *
 *   node --env-file=<arquivo> scripts/create-app-role.mjs | vercel env add DATABASE_APP_URL production
 */
import { randomBytes } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import { buildAppRoleSql, withCredentials } from "./app-role.mjs";

const ROLE = process.env.APP_DB_ROLE || "lom_app";
const ownerUrl = process.env.DATABASE_URL_UNPOOLED;
const pooledUrl = process.env.DATABASE_URL;

if (!ownerUrl || !pooledUrl) {
  console.error("Defina DATABASE_URL e DATABASE_URL_UNPOOLED (dono do banco).");
  process.exit(1);
}

const owner = decodeURIComponent(new URL(ownerUrl).username);
const database = new URL(ownerUrl).pathname.slice(1);
const password = randomBytes(24).toString("hex");

const db = new PrismaClient({ datasourceUrl: ownerUrl });
try {
  for (const statement of buildAppRoleSql({
    role: ROLE,
    password,
    owner,
    database,
  })) {
    await db.$executeRawUnsafe(statement);
  }
} finally {
  await db.$disconnect();
}

// Confere que o papel novo conecta antes de entregar a URL.
const appUrl = withCredentials(pooledUrl, ROLE, password);
const check = new PrismaClient({ datasourceUrl: appUrl });
try {
  await check.$queryRawUnsafe("SELECT 1");
} finally {
  await check.$disconnect();
}

console.error(`Papel ${ROLE} pronto (permissões mínimas).`);
process.stdout.write(appUrl);
