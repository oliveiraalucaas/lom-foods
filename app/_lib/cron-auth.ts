import { createHash, timingSafeEqual } from "node:crypto";

const digest = (value: string) => createHash("sha256").update(value).digest();

/**
 * Confere o "Authorization: Bearer <CRON_SECRET>" que a Vercel envia nos
 * crons. Falha fechada: sem CRON_SECRET configurado, nada passa. A comparação
 * é em tempo constante (hash dos dois lados para igualar o tamanho).
 */
export const isAuthorizedCronRequest = (
  authorization: string | null,
  secret: string | undefined,
): boolean => {
  if (!secret || secret.length < 32 || !authorization) return false;
  return timingSafeEqual(digest(authorization), digest(`Bearer ${secret}`));
};
