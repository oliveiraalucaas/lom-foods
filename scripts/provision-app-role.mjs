/**
 * Cria (ou atualiza) o papel do app pela conexão do dono do banco e confere
 * que ele conecta pela URL do app. Roda no build da Vercel quando
 * DATABASE_APP_PASSWORD está definida. Nunca imprime URLs nem senhas.
 */
import { pathToFileURL } from "node:url";
import { PrismaClient } from "@prisma/client";
import {
  appDatabaseUrl,
  buildAppRoleSql,
  DEFAULT_APP_ROLE,
} from "./app-role.mjs";

export const provisionAppRole = async (ownerUrl, env) => {
  const appUrl = appDatabaseUrl(env);
  if (!appUrl) return false;

  const owner = new URL(ownerUrl);
  const role = env.DATABASE_APP_ROLE || DEFAULT_APP_ROLE;
  const statements = buildAppRoleSql({
    role,
    password: env.DATABASE_APP_PASSWORD,
    owner: decodeURIComponent(owner.username),
    database: owner.pathname.slice(1),
  });

  const db = new PrismaClient({ datasourceUrl: ownerUrl });
  try {
    for (const statement of statements) await db.$executeRawUnsafe(statement);
  } finally {
    await db.$disconnect();
  }

  const check = new PrismaClient({ datasourceUrl: appUrl });
  try {
    await check.$queryRawUnsafe("SELECT 1");
  } finally {
    await check.$disconnect();
  }
  return true;
};

// Uso direto (E2E local/CI): node scripts/provision-app-role.mjs
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const ownerUrl =
    process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
  const done = await provisionAppRole(ownerUrl, process.env);
  console.log(
    done
      ? "Papel do app pronto (permissões mínimas)."
      : "DATABASE_APP_PASSWORD ausente: nada a fazer.",
  );
}
