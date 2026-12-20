import { describe, expect, it } from "vitest";
import {
  buildContentSecurityPolicy,
  STATIC_SECURITY_HEADERS,
} from "@/app/_lib/security-headers";

const directive = (csp: string, name: string) =>
  csp
    .split("; ")
    .find((part) => part.startsWith(`${name} `))
    ?.slice(name.length + 1)
    .split(" ");

describe("buildContentSecurityPolicy", () => {
  const prod = buildContentSecurityPolicy({ nonce: "abc123", isDev: false });

  it("scripts só com o nonce da requisição", () => {
    expect(directive(prod, "script-src")).toEqual([
      "'self'",
      "'nonce-abc123'",
      "'strict-dynamic'",
    ]);
  });

  it("bloqueia plugins, iframes de terceiros e troca de base", () => {
    expect(directive(prod, "object-src")).toEqual(["'none'"]);
    expect(directive(prod, "frame-ancestors")).toEqual(["'none'"]);
    expect(directive(prod, "base-uri")).toEqual(["'self'"]);
    expect(directive(prod, "form-action")).toEqual(["'self'"]);
  });

  it("produção sem eval e com upgrade-insecure-requests", () => {
    expect(prod).not.toContain("unsafe-eval");
    expect(prod).toContain("upgrade-insecure-requests");
  });

  it("desenvolvimento libera eval e websocket do hot reload", () => {
    const dev = buildContentSecurityPolicy({ nonce: "x", isDev: true });
    expect(directive(dev, "script-src")).toContain("'unsafe-eval'");
    expect(directive(dev, "connect-src")).toContain("ws:");
    expect(dev).not.toContain("upgrade-insecure-requests");
  });
});

describe("STATIC_SECURITY_HEADERS", () => {
  it("inclui as proteções básicas", () => {
    const map = Object.fromEntries(
      STATIC_SECURITY_HEADERS.map(({ key, value }) => [key, value]),
    );
    expect(map["X-Content-Type-Options"]).toBe("nosniff");
    expect(map["X-Frame-Options"]).toBe("DENY");
    expect(map["Strict-Transport-Security"]).toMatch(/max-age=\d{8}/);
  });
});
