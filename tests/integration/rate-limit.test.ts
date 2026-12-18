import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/app/_lib/session", () => ({ getSessionUserId: vi.fn() }));
vi.mock("@/app/_lib/request", () => ({ getClientIp: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { createOrder } from "@/app/_actions/order";
import { toggleFavoriteRestaurant } from "@/app/_actions/restaurant";
import { consumeRateLimit, RATE_LIMITS } from "@/app/_lib/rate-limit";
import { getClientIp } from "@/app/_lib/request";
import { searchRestaurants } from "@/app/_data/restaurants";
import { createFixtures, db, Fixtures, resetDatabase } from "../helpers/db";
import { loginAs } from "../helpers/mocks";

let f: Fixtures;

beforeEach(async () => {
  await resetDatabase();
  f = await createFixtures();
  loginAs(f.alice.id);
  vi.mocked(getClientIp).mockResolvedValue("203.0.113.10");
});

const rule = { limit: 3, windowSeconds: 60 };

describe("consumeRateLimit", () => {
  it("libera até o limite e bloqueia depois", async () => {
    const results = [];
    for (let i = 0; i < 5; i++) results.push(await consumeRateLimit("k", rule));
    expect(results).toEqual([true, true, true, false, false]);
  });

  it("chaves diferentes têm contadores independentes", async () => {
    for (let i = 0; i < 3; i++) await consumeRateLimit("a", rule);
    expect(await consumeRateLimit("a", rule)).toBe(false);
    expect(await consumeRateLimit("b", rule)).toBe(true);
  });

  it("libera de novo quando a janela expira", async () => {
    for (let i = 0; i < 4; i++) await consumeRateLimit("k", rule);
    expect(await consumeRateLimit("k", rule)).toBe(false);

    await db.rateLimit.update({
      where: { key: "k" },
      data: { windowStart: new Date(Date.now() - 61_000) },
    });

    expect(await consumeRateLimit("k", rule)).toBe(true);
  });

  it("é atômico: requisições simultâneas não furam o limite", async () => {
    const results = await Promise.all(
      Array.from({ length: 25 }, () =>
        consumeRateLimit("concorrente", { limit: 10, windowSeconds: 60 }),
      ),
    );
    expect(results.filter(Boolean)).toHaveLength(10);
  });
});

describe("limites aplicados nas actions", () => {
  it(`createOrder: bloqueia após ${RATE_LIMITS.createOrder.limit} por minuto`, async () => {
    const input = {
      restaurantId: f.restaurantA.id,
      items: [{ productId: f.burger.id, quantity: 1 }],
    };
    for (let i = 0; i < RATE_LIMITS.createOrder.limit; i++) {
      expect((await createOrder(input)).success).toBe(true);
    }

    expect(await createOrder(input)).toEqual({
      success: false,
      error: "RATE_LIMITED",
    });
    expect(await db.order.count()).toBe(RATE_LIMITS.createOrder.limit);

    // O limite é por usuário: Bob continua podendo pedir.
    loginAs(f.bob.id);
    expect((await createOrder(input)).success).toBe(true);
  });

  it(`toggleFavoriteRestaurant: bloqueia após ${RATE_LIMITS.toggleFavorite.limit} por minuto`, async () => {
    for (let i = 0; i < RATE_LIMITS.toggleFavorite.limit; i++) {
      await toggleFavoriteRestaurant(f.restaurantA.id);
    }
    expect(await toggleFavoriteRestaurant(f.restaurantA.id)).toEqual({
      success: false,
      error: "RATE_LIMITED",
    });
  });

  it(`searchRestaurants: bloqueia após ${RATE_LIMITS.search.limit} por minuto por IP`, async () => {
    for (let i = 0; i < RATE_LIMITS.search.limit; i++) {
      expect((await searchRestaurants("restaurante")).status).toBe("ok");
    }
    expect(await searchRestaurants("restaurante")).toEqual({
      status: "rate_limited",
    });

    vi.mocked(getClientIp).mockResolvedValue("198.51.100.7");
    const other = await searchRestaurants("restaurante");
    expect(other.status === "ok" && other.restaurants).toHaveLength(2);
  });
});
