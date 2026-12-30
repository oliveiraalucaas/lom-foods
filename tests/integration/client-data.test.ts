import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/app/_lib/request", () => ({
  getClientIp: vi.fn().mockResolvedValue("203.0.113.1"),
}));

import { getUserFavoriteRestaurantsWithRestaurant } from "@/app/_data/favorites";
import { getCustomerOrders } from "@/app/_data/orders";
import {
  getCategoryWithProducts,
  getDiscountedProducts,
  getProductPage,
} from "@/app/_data/products";
import {
  getRestaurantMenu,
  getRestaurants,
  searchRestaurants,
} from "@/app/_data/restaurants";
import {
  createFixtures,
  createOrderFor,
  db,
  Fixtures,
  resetDatabase,
} from "../helpers/db";

let f: Fixtures;

beforeEach(async () => {
  await resetDatabase();
  f = await createFixtures();

  // Bob é dono dos dois restaurantes; o id dele nunca pode ir para o navegador.
  await db.restaurant.updateMany({ data: { ownerId: f.bob.id } });
  await db.restaurant.update({
    where: { id: f.restaurantA.id },
    data: { categories: { connect: { id: f.category.id } } },
  });
  await db.userFavoriteRestaurant.create({
    data: { userId: f.alice.id, restaurantId: f.restaurantA.id },
  });
  await createOrderFor({
    userId: f.alice.id,
    restaurantId: f.restaurantA.id,
    productId: f.burger.id,
  });
});

/** Objetos que não são dados simples (ex.: Decimal) em qualquer nível. */
const findNonPlain = (value: unknown, path = "$"): string[] => {
  if (typeof value !== "object" || value === null) return [];
  if (
    !Array.isArray(value) &&
    Object.getPrototypeOf(value) !== Object.prototype
  )
    return [path];
  return Object.entries(value).flatMap(([key, child]) =>
    findNonPlain(child, `${path}.${key}`),
  );
};

describe("dados que vão para componentes client", () => {
  it.each<[string, () => Promise<unknown>]>([
    ["getRestaurants", () => getRestaurants()],
    ["searchRestaurants", () => searchRestaurants("restaurante")],
    ["getRestaurantMenu", () => getRestaurantMenu(f.restaurantA.id)],
    ["getDiscountedProducts", () => getDiscountedProducts(10)],
    ["getCategoryWithProducts", () => getCategoryWithProducts(f.category.id)],
    ["getProductPage", () => getProductPage(f.burger.id)],
    ["getCustomerOrders", () => getCustomerOrders(f.alice.id)],
    [
      "getUserFavoriteRestaurantsWithRestaurant",
      () => getUserFavoriteRestaurantsWithRestaurant(f.alice.id),
    ],
  ])("%s não expõe o dono nem Decimal", async (_name, load) => {
    const data = await load();
    const json = JSON.stringify(data);

    // Garante que veio dado de verdade, e não uma lista vazia.
    expect(json).toContain("https://example.com/");
    expect(json).not.toContain("ownerId");
    expect(json).not.toContain(f.bob.id);
    expect(findNonPlain(data)).toEqual([]);
  });

  it("converte os valores para number sem perder os centavos", async () => {
    const page = await getProductPage(f.fries.id);
    expect(page?.product.price).toBe(17.9);
    expect(page?.product.restaurant.deliveryFee).toBe(5);
  });
});

describe("getRestaurantMenu", () => {
  it("lista só os produtos do próprio restaurante em cada categoria", async () => {
    const menu = await getRestaurantMenu(f.restaurantA.id);

    // A pizza é da mesma categoria, mas de outro restaurante.
    expect(menu?.categories).toHaveLength(1);
    expect(menu?.categories[0]?.products.map((p) => p.name).sort()).toEqual([
      "Batata",
      "Burger",
    ]);
  });

  it("restaurante inexistente retorna null", async () => {
    expect(await getRestaurantMenu(crypto.randomUUID())).toBeNull();
  });
});

describe("getCustomerOrders", () => {
  it("retorna só os pedidos do próprio usuário", async () => {
    const bobOrder = await createOrderFor({
      userId: f.bob.id,
      restaurantId: f.restaurantB.id,
      productId: f.otherRestaurantProduct.id,
    });

    const aliceOrders = await getCustomerOrders(f.alice.id);
    const bobOrders = await getCustomerOrders(f.bob.id);

    expect(aliceOrders).toHaveLength(1);
    expect(aliceOrders[0]?.id).not.toBe(bobOrder.id);
    expect(bobOrders.map((order) => order.id)).toEqual([bobOrder.id]);
  });
});
