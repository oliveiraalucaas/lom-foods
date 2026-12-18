/**
 * URL do banco dos testes E2E.
 *
 * Usa E2E_DATABASE_URL se definida; senão, deriva da DATABASE_URL trocando o
 * nome do banco por "<nome>_e2e". Recusa qualquer banco cujo nome não termine
 * em "_e2e": o E2E apaga e recria o banco inteiro a cada execução.
 */
export const getE2eDatabaseUrl = (env: Record<string, string | undefined>) => {
  const explicit = env.E2E_DATABASE_URL;
  const base = explicit ?? env.DATABASE_URL;

  if (!base) {
    throw new Error(
      "Defina DATABASE_URL (ou E2E_DATABASE_URL) para rodar os testes E2E.",
    );
  }

  const url = new URL(base);
  if (!explicit) {
    url.pathname = `${url.pathname.replace(/\/$/, "")}_e2e`;
  }

  const databaseName = url.pathname.slice(1);
  if (!databaseName.endsWith("_e2e")) {
    throw new Error(
      `Banco E2E recusado: o nome precisa terminar em "_e2e" (recebido "${databaseName}").`,
    );
  }

  return url.toString();
};
