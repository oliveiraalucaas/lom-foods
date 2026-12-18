/**
 * Destino seguro após o login (evita redirecionamento aberto).
 * Aceita caminho interno ("/x") ou URL absoluta do próprio site.
 */
export const safeCallbackPath = (
  raw: string | null | undefined,
  siteUrl?: string,
): string => {
  if (!raw) return "/";

  if (raw.startsWith("/") && !raw.startsWith("//") && !raw.includes("\\")) {
    return raw;
  }

  if (siteUrl) {
    try {
      const target = new URL(raw);
      if (target.origin === new URL(siteUrl).origin) {
        return target.pathname + target.search;
      }
    } catch {
      // URL inválida: cai no padrão
    }
  }

  return "/";
};
