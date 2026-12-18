import { Prisma } from "@prisma/client";
import { describe, expect, it } from "vitest";
import { buildCartFromOrder, OrderWithProducts } from "@/app/_helpers/cart";
import { MAX_ITEM_QUANTITY } from "@/app/_lib/schemas";

const D = (v: string) => new Prisma.Decimal(v);
const now = new Date();

const product = (id: string, restaurantId: string) => ({
  id,
  name: `Produto ${id}`,
  description: "",
  imageUrl: "https://example.com/p.png",
  price: D("10.00"),
  discountPercentage: 0,
  restaurantId,
  categoryId: "cat",
  createdAt: now,
});

const order = (
  items: { product: ReturnType<typeof product>; quantity: number }[],
): OrderWithProducts => ({
  id: "order-1",
  userId: "user-1",
  restaurantId: "rest-a",
  restaurant: {
    id: "rest-a",
    name: "Restaurante A",
    imageUrl: "https://example.com/a.png",
    deliveryFee: D("5.00"),
    deliveryTimeMinutes: 30,
  },
  deliveryFee: D("5.00"),
  deliveryTimeMinutes: 30,
  subtotalPrice: D("0"),
  totalPrice: D("0"),
  totalDiscounts: D("0"),
  createdAt: now,
  status: "CONFIRMED",
  products: items.map(({ product, quantity }, i) => ({
    id: `item-${i}`,
    orderId: "order-1",
    productId: product.id,
    product,
    quantity,
    unitPrice: D("10.00"),
    discountPercentage: 0,
  })),
});

describe("buildCartFromOrder (Refazer pedido)", () => {
  it("monta a sacola só com os itens do pedido e o restaurante dele", () => {
    const cart = buildCartFromOrder(
      order([
        { product: product("p1", "rest-a"), quantity: 2 },
        { product: product("p2", "rest-a"), quantity: 1 },
      ]),
    );

    expect(cart.map((p) => [p.id, p.quantity])).toEqual([
      ["p1", 2],
      ["p2", 1],
    ]);
    expect(new Set(cart.map((p) => p.restaurant.id))).toEqual(
      new Set(["rest-a"]),
    );
    expect(cart[0].restaurant.deliveryFee.toString()).toBe("5");
  });

  it("ignora produto que não pertence mais ao restaurante do pedido", () => {
    const cart = buildCartFromOrder(
      order([
        { product: product("p1", "rest-a"), quantity: 1 },
        { product: product("p-movido", "rest-b"), quantity: 1 },
      ]),
    );

    expect(cart.map((p) => p.id)).toEqual(["p1"]);
  });

  it("respeita o limite de quantidade por item", () => {
    const cart = buildCartFromOrder(
      order([{ product: product("p1", "rest-a"), quantity: 500 }]),
    );

    expect(cart[0].quantity).toBe(MAX_ITEM_QUANTITY);
  });
});
