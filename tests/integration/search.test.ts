import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/app/_lib/request", () => ({
  getClientIp: vi.fn().mockResolvedValue("203.0.113.1"),
}));
import { searchRestaurants } from "@/app/_data/restaurants";
import { MAX_SEARCH_LENGTH, MAX_SEARCH_RESULTS } from "@/app/_lib/schemas";
import { createFixtures, db, resetDatabase } from "../helpers/db";

beforeEach(async () => {
  await resetDatabase();
  await createFixtures();
});

describe("searchRestaurants", () => {
  it("busca sem diferenciar maiúsculas", async () => {
    const result = await searchRestaurants("restaurante a");
    expect(result.status).toBe("ok");
    if (result.status !== "ok") return;
    expect(result.term).toBe("restaurante a");
    expect(result.restaurants.map((r) => r.name)).toEqual(["Restaurante A"]);
  });

  it.each([
    ["vazia", ""],
    ["só espaços", "   "],
    ["longa demais", "a".repeat(MAX_SEARCH_LENGTH + 1)],
    ["não-string", { contains: "" }],
  ])("busca %s é recusada como inválida", async (_label, search) => {
    expect(await searchRestaurants(search)).toEqual({ status: "invalid" });
  });

  it(`limita a ${MAX_SEARCH_RESULTS} resultados`, async () => {
    await db.restaurant.createMany({
      data: Array.from({ length: MAX_SEARCH_RESULTS + 5 }, (_, i) => ({
        name: `Restaurante Extra ${i}`,
        imageUrl: "https://example.com/x.png",
        deliveryFee: "1.00",
        deliveryTimeMinutes: 10,
      })),
    });

    const result = await searchRestaurants("restaurante");
    expect(result.status === "ok" && result.restaurants).toHaveLength(
      MAX_SEARCH_RESULTS,
    );
  });
});
