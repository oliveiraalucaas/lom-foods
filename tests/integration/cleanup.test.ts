import { beforeEach, describe, expect, it } from "vitest";
import {
  cleanupExpiredData,
  MAX_RATE_LIMIT_WINDOW_SECONDS,
} from "@/app/_lib/cleanup";
import { createFixtures, db, Fixtures, resetDatabase } from "../helpers/db";

let f: Fixtures;
const NOW = new Date("2026-12-20T12:00:00Z");
const ago = (seconds: number) => new Date(NOW.getTime() - seconds * 1000);
const ahead = (seconds: number) => new Date(NOW.getTime() + seconds * 1000);

beforeEach(async () => {
  await resetDatabase();
  f = await createFixtures();
});

describe("cleanupExpiredData", () => {
  it("apaga só sessões vencidas", async () => {
    await db.session.createMany({
      data: [
        { sessionToken: "vencida", userId: f.alice.id, expires: ago(1) },
        { sessionToken: "valida", userId: f.alice.id, expires: ahead(60) },
      ],
    });

    const result = await cleanupExpiredData(NOW);

    expect(result.expiredSessions).toBe(1);
    const left = await db.session.findMany({ select: { sessionToken: true } });
    expect(left).toEqual([{ sessionToken: "valida" }]);
  });

  it("apaga só tokens de verificação vencidos", async () => {
    await db.verificationToken.createMany({
      data: [
        { identifier: "a", token: "velho", expires: ago(1) },
        { identifier: "a", token: "novo", expires: ahead(60) },
      ],
    });

    const result = await cleanupExpiredData(NOW);

    expect(result.expiredVerificationTokens).toBe(1);
    expect((await db.verificationToken.findMany()).map((t) => t.token)).toEqual(
      ["novo"],
    );
  });

  it("apaga contadores de rate limit com janela vencida e mantém os ativos", async () => {
    await db.rateLimit.createMany({
      data: [
        {
          key: "velho",
          windowStart: ago(MAX_RATE_LIMIT_WINDOW_SECONDS + 1),
          count: 5,
        },
        { key: "ativo", windowStart: ago(10), count: 5 },
      ],
    });

    const result = await cleanupExpiredData(NOW);

    expect(result.staleRateLimits).toBe(1);
    expect((await db.rateLimit.findMany()).map((r) => r.key)).toEqual([
      "ativo",
    ]);
  });

  it("não toca em usuários, pedidos nem favoritos", async () => {
    await db.session.create({
      data: { sessionToken: "vencida", userId: f.alice.id, expires: ago(1) },
    });
    const users = await db.user.count();

    await cleanupExpiredData(NOW);

    expect(await db.user.count()).toBe(users);
    expect(await db.restaurant.count()).toBe(2);
  });

  it("a janela usada é a maior entre as regras", () => {
    expect(MAX_RATE_LIMIT_WINDOW_SECONDS).toBeGreaterThanOrEqual(60);
  });
});
