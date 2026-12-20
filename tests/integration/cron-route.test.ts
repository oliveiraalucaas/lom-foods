import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { GET } from "@/app/api/cron/cleanup/route";
import { createFixtures, db, Fixtures, resetDatabase } from "../helpers/db";

const SECRET = "c".repeat(48);
let f: Fixtures;

const call = (authorization?: string) =>
  GET(
    new NextRequest("http://localhost/api/cron/cleanup", {
      headers: authorization ? { authorization } : {},
    }),
  );

beforeEach(async () => {
  await resetDatabase();
  f = await createFixtures();
  await db.session.create({
    data: {
      sessionToken: "vencida",
      userId: f.alice.id,
      expires: new Date(Date.now() - 1000),
    },
  });
  vi.stubEnv("CRON_SECRET", SECRET);
  vi.spyOn(console, "log").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("GET /api/cron/cleanup", () => {
  it("sem o segredo responde 401 e não apaga nada", async () => {
    for (const header of [undefined, "Bearer errado", `Bearer ${SECRET}!`]) {
      const response = await call(header);
      expect(response.status).toBe(401);
    }
    expect(await db.session.count()).toBe(1);
  });

  it("sem CRON_SECRET configurado, recusa (falha fechada)", async () => {
    vi.stubEnv("CRON_SECRET", "");
    expect((await call("Bearer ")).status).toBe(401);
    expect(await db.session.count()).toBe(1);
  });

  it("com o segredo, limpa e devolve os totais", async () => {
    const response = await call(`Bearer ${SECRET}`);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      ok: true,
      expiredSessions: 1,
      expiredVerificationTokens: 0,
      staleRateLimits: 0,
    });
    expect(await db.session.count()).toBe(0);
  });
});
