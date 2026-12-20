/**
 * Papel do Postgres com o mínimo de permissões para o app em execução:
 * ler e gravar dados (SELECT/INSERT/UPDATE/DELETE), sem DDL, TRUNCATE nem
 * acesso à tabela de migrations. As migrations continuam com o dono do banco.
 */

const IDENTIFIER = /^[a-z_][a-z0-9_]{0,62}$/;
const PASSWORD = /^[A-Za-z0-9]{32,128}$/;

const ident = (name) => {
  if (!IDENTIFIER.test(name))
    throw new Error(`identificador inválido: ${name}`);
  return `"${name}"`;
};

/** SQL idempotente: cria ou atualiza o papel e aplica as permissões. */
export const buildAppRoleSql = ({ role, password, owner, database }) => {
  if (!PASSWORD.test(password)) throw new Error("senha fora do formato");
  const r = ident(role);
  const o = ident(owner);
  const d = ident(database);

  return [
    `DO $$ BEGIN
       IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = '${role}') THEN
         CREATE ROLE ${r} LOGIN PASSWORD '${password}';
       ELSE
         ALTER ROLE ${r} LOGIN PASSWORD '${password}';
       END IF;
     END $$`,
    `ALTER ROLE ${r} NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS`,
    `REVOKE CREATE ON SCHEMA public FROM PUBLIC`,
    `GRANT CONNECT ON DATABASE ${d} TO ${r}`,
    `GRANT USAGE ON SCHEMA public TO ${r}`,
    `GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO ${r}`,
    `REVOKE ALL ON TABLE public."_prisma_migrations" FROM ${r}`,
    `GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO ${r}`,
    // Tabelas criadas por migrations futuras (feitas pelo dono) já nascem liberadas.
    `ALTER DEFAULT PRIVILEGES FOR ROLE ${o} IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO ${r}`,
    `ALTER DEFAULT PRIVILEGES FOR ROLE ${o} IN SCHEMA public GRANT USAGE, SELECT ON SEQUENCES TO ${r}`,
  ];
};

/** Mesma URL (host, banco, parâmetros), trocando usuário e senha. */
export const withCredentials = (url, user, password) => {
  const parsed = new URL(url);
  parsed.username = user;
  parsed.password = password;
  return parsed.toString();
};

export const DEFAULT_APP_ROLE = "lom_app";

/**
 * URL do app com o papel de permissões mínimas: a DATABASE_URL (com pool),
 * trocando usuário e senha por DATABASE_APP_ROLE / DATABASE_APP_PASSWORD.
 * Sem DATABASE_APP_PASSWORD, devolve undefined e o app usa a DATABASE_URL.
 */
export const appDatabaseUrl = (env) => {
  const password = env.DATABASE_APP_PASSWORD;
  if (!password) return undefined;
  if (!env.DATABASE_URL) throw new Error("DATABASE_URL não definida");
  if (!PASSWORD.test(password))
    throw new Error("DATABASE_APP_PASSWORD fora do formato");
  const role = env.DATABASE_APP_ROLE || DEFAULT_APP_ROLE;
  ident(role);
  return withCredentials(env.DATABASE_URL, role, password);
};
