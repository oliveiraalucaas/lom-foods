import { headers } from "next/headers";

/**
 * IP do cliente. Em produção (Vercel), o primeiro valor de x-forwarded-for
 * é definido pela própria plataforma. Fora dela, cai em "unknown".
 */
export const getClientIp = async (): Promise<string> => {
  const requestHeaders = await headers();
  const forwardedFor = requestHeaders.get("x-forwarded-for");
  const ip =
    forwardedFor?.split(",")[0]?.trim() || requestHeaders.get("x-real-ip");
  return ip || "unknown";
};
