/**
 * Build na Vercel: aplica migrations, roda o seed (idempotente) e gera o
 * build do Next.
 *
 * Migrations e seed usam a conexão DIRETA do Neon (DATABASE_URL_UNPOOLED,
 * criada pela integração); o app em execução usa a conexão com pool
 * (DATABASE_URL). Em previews, a integração do Neon aponta essas variáveis
 * para um branch de banco próprio do deploy, nunca para o de produção.
 */
import { execSync } from "node:child_process";
import { previewDatabaseError } from "./database-guard.mjs";

const pooledUrl = process.env.DATABASE_URL;
const directUrl = process.env.DATABASE_URL_UNPOOLED || pooledUrl;

if (!pooledUrl || !directUrl) {
  console.error(
    "DATABASE_URL não definida: conecte o banco Neon ao projeto na Vercel.",
  );
  process.exit(1);
}

const guardError = previewDatabaseError({
  vercelEnv: process.env.VERCEL_ENV,
  databaseUrls: [pooledUrl, directUrl, process.env.DATABASE_APP_URL],
  productionHost: process.env.PRODUCTION_DATABASE_HOST,
});
if (guardError) {
  console.error(guardError);
  process.exit(1);
}

const run = (command, env = process.env) => {
  console.log(`\n> ${command}`);
  execSync(command, { stdio: "inherit", env });
};

const withDirectUrl = { ...process.env, DATABASE_URL: directUrl };

console.log(`Ambiente Vercel: ${process.env.VERCEL_ENV ?? "desconhecido"}`);
run("npx prisma migrate deploy", withDirectUrl);
run("npx prisma db seed", withDirectUrl);
run("npx next build");
