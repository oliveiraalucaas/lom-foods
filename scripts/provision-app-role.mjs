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

// Erro do banco sem segredos: só a mensagem, com a senha e URLs mascaradas.
export const safeError = (error, password) => {
  const raw = String(error?.meta?.message ?? error?.message ?? error);
  return new Error(
    `Falha ao preparar o papel do app: ${raw
      .replaceAll(password, "***")
      .replace(/postgres(ql)?:\/\/\S+/g, "<url>")}`,
  );
};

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
  const check = new PrismaClient({ datasourceUrl: appUrl });
  try {
    for (const statement of statements) await db.$executeRawUnsafe(statement);
    await check.$queryRawUnsafe("SELECT 1");
  } catch (error) {
    throw safeError(error, env.DATABASE_APP_PASSWORD);
  } finally {
    await db.$disconnect();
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
