/**
 * Cabeçalhos de segurança.
 *
 * - O CSP é gerado por requisição em proxy.ts, com um nonce novo: só os
 *   scripts que o Next marca com esse nonce rodam ('strict-dynamic').
 * - Os demais cabeçalhos são fixos e vão para todas as rotas via
 *   next.config.mjs.
 */

/** Origens de imagens carregadas direto pelo navegador (avatares). */
export const IMAGE_ORIGINS = [
  "https://utfs.io",
  "https://lh3.googleusercontent.com",
] as const;

export const buildContentSecurityPolicy = ({
  nonce,
  isDev,
}: {
  nonce: string;
  isDev: boolean;
}): string => {
  const directives: Record<string, string[]> = {
    "default-src": ["'self'"],
    // Em desenvolvimento o React usa eval para mensagens de erro melhores.
    "script-src": [
      "'self'",
      `'nonce-${nonce}'`,
      "'strict-dynamic'",
      ...(isDev ? ["'unsafe-eval'"] : []),
    ],
    // Radix e sonner posicionam elementos com atributos style inline.
    "style-src": ["'self'", "'unsafe-inline'"],
    "img-src": ["'self'", "blob:", "data:", ...IMAGE_ORIGINS],
    "font-src": ["'self'"],
    "connect-src": ["'self'", ...(isDev ? ["ws:"] : [])],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
    "frame-ancestors": ["'none'"],
  };

  const policy = Object.entries(directives)
    .map(([name, values]) => `${name} ${values.join(" ")}`)
    .join("; ");

  return isDev ? policy : `${policy}; upgrade-insecure-requests`;
};

export const STATIC_SECURITY_HEADERS = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
] as const;
