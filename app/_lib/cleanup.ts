import { db } from "./prisma";
import { RATE_LIMITS } from "./rate-limit";

/** Maior janela entre as regras: linhas mais velhas que isso não contam mais. */
export const MAX_RATE_LIMIT_WINDOW_SECONDS = Math.max(
  ...Object.values(RATE_LIMITS).map((rule) => rule.windowSeconds),
);

export interface CleanupResult {
  expiredSessions: number;
  expiredVerificationTokens: number;
  staleRateLimits: number;
}

/**
 * Apaga dados que já não servem para nada:
 * - sessões vencidas (inclusive as das contas demo, que duram 1 dia);
 * - tokens de verificação vencidos;
 * - contadores de rate limit cuja janela já passou. Apagar uma janela vencida
 *   equivale a reiniciá-la, que é o que o próximo UPSERT faria.
 */
export const cleanupExpiredData = async (
  now: Date = new Date(),
): Promise<CleanupResult> => {
  const rateLimitCutoff = new Date(
    now.getTime() - MAX_RATE_LIMIT_WINDOW_SECONDS * 1000,
  );

  const [sessions, tokens, rateLimits] = await db.$transaction([
    db.session.deleteMany({ where: { expires: { lt: now } } }),
    db.verificationToken.deleteMany({ where: { expires: { lt: now } } }),
    db.rateLimit.deleteMany({
      where: { windowStart: { lt: rateLimitCutoff } },
    }),
  ]);

  return {
    expiredSessions: sessions.count,
    expiredVerificationTokens: tokens.count,
    staleRateLimits: rateLimits.count,
  };
};
