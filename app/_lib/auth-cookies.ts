/**
 * Mesma regra do NextAuth v4 para decidir cookies seguros: HTTPS (NEXTAUTH_URL
 * com https) ou deploy na Vercel. Usada na configuração do NextAuth e no login
 * de demonstração, para que os dois usem o mesmo nome de cookie.
 */
export const shouldUseSecureCookies = (): boolean =>
  (process.env.NEXTAUTH_URL ?? "").startsWith("https://") ||
  Boolean(process.env.VERCEL);

export const sessionCookieName = (): string =>
  `${shouldUseSecureCookies() ? "__Secure-" : ""}next-auth.session-token`;
