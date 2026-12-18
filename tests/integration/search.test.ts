import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/app/_lib/request", () => ({
  getClientIp: vi.fn().mockResolvedValue("203.0.113.1"),
}));
import { searchForRestaurants } from "@/app/restaurants/_actions/search";
import { MAX_SEARCH_LENGTH, MAX_SEARCH_RESULTS } from "@/app/_lib/schemas";
import { createFixtures, db, resetDatabase } from "../helpers/db";

beforeEach(async () => {
  await resetDatabase();
  await createFixtures();
});

describe("searchForRestaurants", () => {
  it("busca sem diferenciar maiúsculas", async () => {
    const result = await searchForRestaurants("restaurante a");
    expect(result.map((r) => r.name)).toEqual(["Restaurante A"]);
  });

  it.each([
    ["vazia", ""],
    ["só espaços", "   "],
    ["longa demais", "a".repeat(MAX_SEARCH_LENGTH + 1)],
    ["não-string", { contains: "" }],
  ])("busca %s retorna lista vazia", async (_label, search) => {
    expect(await searchForRestaurants(search)).toEqual([]);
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

    const result = await searchForRestaurants("restaurante");
    expect(result).toHaveLength(MAX_SEARCH_RESULTS);
  });
});
