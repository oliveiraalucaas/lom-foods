/**
 * Trava: um deploy de preview nunca pode usar o banco de produção.
 *
 * No Neon, cada branch de banco tem o próprio endpoint ("ep-..."); a
 * conexão com pool usa o mesmo endpoint com o sufixo "-pooler". A Vercel
 * guarda o endpoint de produção em PRODUCTION_DATABASE_HOST (só no
 * ambiente Preview, não é segredo) e o build compara.
 */

/** "ep-abc-123-pooler.sa-east-1.aws.neon.tech" -> "ep-abc-123" */
export const neonEndpointId = (hostOrUrl) => {
  if (!hostOrUrl) return null;
  const host = hostOrUrl.includes("://")
    ? new URL(hostOrUrl).hostname
    : hostOrUrl;
  const first = host.split(".")[0] ?? "";
  return first.replace(/-pooler$/, "").toLowerCase() || null;
};

/**
 * Devolve uma mensagem de erro se o deploy não puder seguir, ou null.
 * Fora de preview (produção, local) não há o que checar.
 */
export const previewDatabaseError = ({
  vercelEnv,
  databaseUrls,
  productionHost,
}) => {
  if (vercelEnv !== "preview") return null;

  const productionEndpoint = neonEndpointId(productionHost);
  if (!productionEndpoint) {
    return "PRODUCTION_DATABASE_HOST não definida no ambiente Preview: sem ela não dá para garantir que a preview não usa o banco de produção.";
  }

  const usesProduction = databaseUrls
    .filter(Boolean)
    .some((url) => neonEndpointId(url) === productionEndpoint);

  return usesProduction
    ? "Preview apontando para o banco de PRODUÇÃO. Ative no Neon (integração da Vercel) a criação de um branch de banco por preview."
    : null;
};
