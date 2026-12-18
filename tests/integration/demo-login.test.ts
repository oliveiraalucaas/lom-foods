import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const cookieSet = vi.fn();
vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({ set: cookieSet })),
}));
vi.mock("@/app/_lib/request", () => ({ getClientIp: vi.fn() }));

import { signInAsDemo } from "@/app/_actions/demo";
import { DEMO_ACCOUNTS } from "@/app/_lib/demo";
import { getClientIp } from "@/app/_lib/request";
import { db, resetDatabase } from "../helpers/db";

beforeEach(async () => {
  await resetDatabase();
  cookieSet.mockClear();
  vi.mocked(getClientIp).mockResolvedValue("203.0.113.20");
  vi.stubEnv("NEXTAUTH_URL", "http://localhost:3000");
  vi.stubEnv("VERCEL", "");
  for (const account of Object.values(DEMO_ACCOUNTS)) {
    await db.user.create({
      data: { id: account.id, email: account.email, name: account.name },
    });
  }
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("signInAsDemo", () => {
  it("desligado por padrão: não cria sessão nem cookie", async () => {
    vi.stubEnv("DEMO_LOGIN_ENABLED", "");
    expect(await signInAsDemo("customer")).toEqual({
      success: false,
      error: "DEMO_DISABLED",
    });
    expect(await db.session.count()).toBe(0);
    expect(cookieSet).not.toHaveBeenCalled();
  });

  it("ligado: cria sessão da conta demo e cookie httpOnly", async () => {
    vi.stubEnv("DEMO_LOGIN_ENABLED", "true");

    const result = await signInAsDemo("owner");

    expect(result).toEqual({
      success: true,
      data: { redirectTo: "/dashboard" },
    });
    const session = await db.session.findFirstOrThrow();
    expect(session.userId).toBe(DEMO_ACCOUNTS.owner.id);
    expect(session.sessionToken).toMatch(/^[0-9a-f]{64}$/);
    expect(cookieSet).toHaveBeenCalledWith(
      "next-auth.session-token",
      session.sessionToken,
      expect.objectContaining({
        httpOnly: true,
        sameSite: "lax",
        secure: false,
      }),
    );
  });

  it("em HTTPS usa cookie __Secure- e secure", async () => {
    vi.stubEnv("DEMO_LOGIN_ENABLED", "true");
    vi.stubEnv("NEXTAUTH_URL", "https://lomfoods.example");

    await signInAsDemo("customer");

    expect(cookieSet).toHaveBeenCalledWith(
      "__Secure-next-auth.session-token",
      expect.any(String),
      expect.objectContaining({ secure: true }),
    );
  });

  it("só aceita as contas demo conhecidas", async () => {
    vi.stubEnv("DEMO_LOGIN_ENABLED", "true");
    for (const account of ["admin", DEMO_ACCOUNTS.owner.id, { id: "x" }]) {
      expect(await signInAsDemo(account)).toEqual({
        success: false,
        error: "INVALID_INPUT",
      });
    }
    expect(await db.session.count()).toBe(0);
  });

  it("sem as contas do seed não loga", async () => {
    vi.stubEnv("DEMO_LOGIN_ENABLED", "true");
    await db.user.deleteMany();
    expect(await signInAsDemo("customer")).toEqual({
      success: false,
      error: "DEMO_DISABLED",
    });
  });

  it("limita tentativas por IP", async () => {
    vi.stubEnv("DEMO_LOGIN_ENABLED", "true");
    for (let i = 0; i < 10; i++) {
      expect((await signInAsDemo("customer")).success).toBe(true);
    }
    expect(await signInAsDemo("customer")).toEqual({
      success: false,
      error: "RATE_LIMITED",
    });
  });
});
