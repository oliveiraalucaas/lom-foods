/**
 * URL do banco de testes.
 *
 * Usa TEST_DATABASE_URL se definida; senão, deriva da DATABASE_URL trocando o
 * nome do banco por "<nome>_test". Recusa qualquer banco cujo nome não termine
 * em "_test", para que os testes (que apagam dados) nunca rodem no banco de
 * desenvolvimento ou de produção.
 */
export const getTestDatabaseUrl = (env: Record<string, string | undefined>) => {
  const explicit = env.TEST_DATABASE_URL;
  const base = explicit ?? env.DATABASE_URL;

  if (!base) {
    throw new Error(
      "Defina DATABASE_URL (ou TEST_DATABASE_URL) no .env para rodar os testes.",
    );
  }

  const url = new URL(base);
  if (!explicit) {
    url.pathname = `${url.pathname.replace(/\/$/, "")}_test`;
  }

  const databaseName = url.pathname.slice(1);
  if (!databaseName.endsWith("_test")) {
    throw new Error(
      `Banco de testes recusado: o nome precisa terminar em "_test" (recebido "${databaseName}").`,
    );
  }

  return url.toString();
};
