import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/app/_lib/session", () => ({ getSessionUserId: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { toggleFavoriteRestaurant } from "@/app/_actions/restaurant";
import {
  getUserFavoriteRestaurants,
  getUserFavoriteRestaurantsWithRestaurant,
} from "@/app/_data/favorites";
import { createFixtures, db, Fixtures, resetDatabase } from "../helpers/db";
import { loginAs } from "../helpers/mocks";

let f: Fixtures;

beforeEach(async () => {
  await resetDatabase();
  f = await createFixtures();
  loginAs(f.alice.id);
});

describe("toggleFavoriteRestaurant", () => {
  it("recusa usuário não autenticado", async () => {
    loginAs(null);

    const result = await toggleFavoriteRestaurant(f.restaurantA.id);

    expect(result).toEqual({ success: false, error: "UNAUTHENTICATED" });
    expect(await db.userFavoriteRestaurant.count()).toBe(0);
  });

  it("favorita e desfavorita apenas para o usuário da sessão", async () => {
    const first = await toggleFavoriteRestaurant(f.restaurantA.id);
    expect(first).toEqual({ success: true, data: { isFavorite: true } });

    const favorites = await db.userFavoriteRestaurant.findMany();
    expect(favorites).toHaveLength(1);
    expect(favorites[0]?.userId).toBe(f.alice.id);

    const second = await toggleFavoriteRestaurant(f.restaurantA.id);
    expect(second).toEqual({ success: true, data: { isFavorite: false } });
    expect(await db.userFavoriteRestaurant.count()).toBe(0);
  });

  it("não mexe nos favoritos de outro usuário", async () => {
    await db.userFavoriteRestaurant.create({
      data: { userId: f.bob.id, restaurantId: f.restaurantA.id },
    });

    // Alice favorita e desfavorita: o favorito do Bob continua lá.
    await toggleFavoriteRestaurant(f.restaurantA.id);
    await toggleFavoriteRestaurant(f.restaurantA.id);

    const bobFavorites = await db.userFavoriteRestaurant.findMany({
      where: { userId: f.bob.id },
    });
    expect(bobFavorites).toHaveLength(1);
  });

  it("recusa id inválido e restaurante inexistente", async () => {
    expect(await toggleFavoriteRestaurant("nao-e-uuid")).toEqual({
      success: false,
      error: "INVALID_INPUT",
    });
    expect(await toggleFavoriteRestaurant(crypto.randomUUID())).toEqual({
      success: false,
      error: "RESTAURANT_NOT_FOUND",
    });
  });
});

describe("leitura de favoritos (vazamento para visitante anônimo)", () => {
  beforeEach(async () => {
    await db.userFavoriteRestaurant.create({
      data: { userId: f.bob.id, restaurantId: f.restaurantA.id },
    });
  });

  it.each([
    ["undefined", undefined],
    ["null", null],
    ["string vazia", ""],
  ])(
    "sem usuário (%s) não retorna favoritos de ninguém",
    async (_label, userId) => {
      expect(await getUserFavoriteRestaurants(userId)).toEqual([]);
      expect(await getUserFavoriteRestaurantsWithRestaurant(userId)).toEqual(
        [],
      );
    },
  );

  it("com usuário retorna só os favoritos dele", async () => {
    expect(await getUserFavoriteRestaurants(f.alice.id)).toEqual([]);

    const bob = await getUserFavoriteRestaurants(f.bob.id);
    expect(bob.map((fav) => fav.userId)).toEqual([f.bob.id]);
  });
});
