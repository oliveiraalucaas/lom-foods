import { createHmac } from "node:crypto";
import { db } from "./prisma";

export interface RateLimitRule {
  /** Máximo de requisições permitidas na janela. */
  limit: number;
  /** Tamanho da janela em segundos. */
  windowSeconds: number;
}

export const RATE_LIMITS = {
  createOrder: { limit: 10, windowSeconds: 60 },
  toggleFavorite: { limit: 30, windowSeconds: 60 },
  search: { limit: 30, windowSeconds: 60 },
  updateOrderStatus: { limit: 60, windowSeconds: 60 },
  createReview: { limit: 10, windowSeconds: 60 },
  demoLogin: { limit: 10, windowSeconds: 60 },
  exportAccount: { limit: 5, windowSeconds: 60 },
  deleteAccount: { limit: 5, windowSeconds: 60 },
} satisfies Record<string, RateLimitRule>;

/**
 * Chave guardada no banco: o prefixo fica legível ("search:", "order:") e o
 * identificador (IP ou id do usuário) vira um HMAC. Assim a tabela não guarda
 * IP de visitante (dado pessoal) e não dá para reverter o hash sem o segredo.
 */
export const rateLimitStorageKey = (key: string): string => {
  const separator = key.indexOf(":");
  const prefix = separator >= 0 ? key.slice(0, separator + 1) : "";
  const identifier = separator >= 0 ? key.slice(separator + 1) : key;
  const secret = process.env.NEXTAUTH_SECRET || "lom-foods-rate-limit";
  const digest = createHmac("sha256", secret)
    .update(identifier)
    .digest("hex")
    .slice(0, 32);
  return `${prefix}${digest}`;
};

/**
 * Limite de requisições em janela fixa, guardado no Postgres.
 *
 * Um único INSERT ... ON CONFLICT DO UPDATE é atômico: requisições
 * simultâneas da mesma chave não conseguem "furar" o limite.
 * Retorna true se a requisição pode seguir.
 */
export const consumeRateLimit = async (
  key: string,
  { limit, windowSeconds }: RateLimitRule,
): Promise<boolean> => {
  const storageKey = rateLimitStorageKey(key);
  const [row] = await db.$queryRaw<{ count: number }[]>`
    INSERT INTO "rate_limits" ("key", "window_start", "count")
    VALUES (${storageKey}, now(), 1)
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE
        WHEN "rate_limits"."window_start" <= now() - make_interval(secs => ${windowSeconds})
        THEN 1
        ELSE "rate_limits"."count" + 1
      END,
      "window_start" = CASE
        WHEN "rate_limits"."window_start" <= now() - make_interval(secs => ${windowSeconds})
        THEN now()
        ELSE "rate_limits"."window_start"
      END
    RETURNING "count"
  `;

  if (!row) throw new Error("rate limit: UPSERT não retornou linha");
  return row.count <= limit;
};
