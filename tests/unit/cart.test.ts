import { Prisma } from "@/prisma/generated/client";
import { describe, expect, it } from "vitest";
import {
  buildCartFromOrder,
  CartProduct,
  cartReducer,
  clampQuantity,
  hasProductsFromOtherRestaurant,
  OrderWithProducts,
  parseStoredCart,
} from "@/app/_helpers/cart";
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
    ownerId: null,
  },
  deliveryFee: D("5.00"),
  deliveryTimeMinutes: 30,
  subtotalPrice: D("0"),
  totalPrice: D("0"),
  totalDiscounts: D("0"),
  createdAt: now,
  status: "CONFIRMED",
  statusUpdatedAt: now,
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
    expect(cart[0]?.restaurant.deliveryFee.toString()).toBe("5");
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

    expect(cart[0]?.quantity).toBe(MAX_ITEM_QUANTITY);
  });
});

// ---------------------------------------------------------------------------
// Reducer da sacola
// ---------------------------------------------------------------------------

const item = (id: string, restaurantId: string, quantity = 1): CartProduct => ({
  ...product(id, restaurantId),
  restaurant: {
    id: restaurantId,
    deliveryFee: D("5.00"),
    deliveryTimeMinutes: 30,
  },
  quantity,
});

describe("cartReducer", () => {
  it("adicionar produto repetido soma a quantidade", () => {
    let cart = cartReducer([], {
      type: "add",
      product: item("p1", "rest-a", 2),
    });
    cart = cartReducer(cart, { type: "add", product: item("p1", "rest-a", 3) });
    expect(cart.map((p) => [p.id, p.quantity])).toEqual([["p1", 5]]);
  });

  it("produto de outro restaurante substitui a sacola (um restaurante por vez)", () => {
    let cart = cartReducer([], { type: "add", product: item("p1", "rest-a") });
    cart = cartReducer(cart, { type: "add", product: item("p2", "rest-a") });
    cart = cartReducer(cart, { type: "add", product: item("x1", "rest-b") });
    expect(cart.map((p) => p.id)).toEqual(["x1"]);
  });

  it("quantidade nunca passa do limite nem fica abaixo de 1", () => {
    let cart = cartReducer([], {
      type: "add",
      product: item("p1", "rest-a", MAX_ITEM_QUANTITY),
    });
    cart = cartReducer(cart, { type: "increase", productId: "p1" });
    cart = cartReducer(cart, { type: "add", product: item("p1", "rest-a", 5) });
    expect(cart[0]?.quantity).toBe(MAX_ITEM_QUANTITY);

    cart = cartReducer(cart, {
      type: "replace",
      products: [item("p1", "rest-a", 1)],
    });
    cart = cartReducer(cart, { type: "decrease", productId: "p1" });
    expect(cart[0]?.quantity).toBe(1);
  });

  it("quantidade inválida vira 1", () => {
    expect(clampQuantity(0)).toBe(1);
    expect(clampQuantity(-3)).toBe(1);
    expect(clampQuantity(Number.NaN)).toBe(1);
    expect(clampQuantity(2.7)).toBe(2);
  });

  it("remover e limpar", () => {
    let cart = cartReducer([], { type: "add", product: item("p1", "rest-a") });
    cart = cartReducer(cart, { type: "add", product: item("p2", "rest-a") });
    cart = cartReducer(cart, { type: "remove", productId: "p1" });
    expect(cart.map((p) => p.id)).toEqual(["p2"]);
    expect(cartReducer(cart, { type: "clear" })).toEqual([]);
  });

  it("hasProductsFromOtherRestaurant", () => {
    const cart = [item("p1", "rest-a")];
    expect(hasProductsFromOtherRestaurant(cart, "rest-a")).toBe(false);
    expect(hasProductsFromOtherRestaurant(cart, "rest-b")).toBe(true);
    expect(hasProductsFromOtherRestaurant([], "rest-b")).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Sacola salva no navegador
// ---------------------------------------------------------------------------

describe("parseStoredCart", () => {
  const stored = (data: unknown) => JSON.stringify(data);

  it("restaura uma sacola válida (Decimal vira string no JSON)", () => {
    const cart = parseStoredCart(stored([item("p1", "rest-a", 2)]));
    expect(cart.map((p) => [p.id, p.quantity])).toEqual([["p1", 2]]);
  });

  it.each([
    ["vazio", null],
    ["JSON inválido", "{oops"],
    ["não é lista", stored({ id: "p1" })],
    ["item sem campos", stored([{ id: "p1" }])],
    ["dois restaurantes", stored([item("p1", "rest-a"), item("p2", "rest-b")])],
    ["produto repetido", stored([item("p1", "rest-a"), item("p1", "rest-a")])],
    [
      "restaurante inconsistente",
      stored([{ ...item("p1", "rest-a"), restaurant: { id: "rest-b" } }]),
    ],
  ])("descarta dado inválido: %s", (_label, raw) => {
    expect(parseStoredCart(raw)).toEqual([]);
  });

  it("corrige quantidade fora do limite", () => {
    const cart = parseStoredCart(stored([item("p1", "rest-a", 1000)]));
    expect(cart[0]?.quantity).toBe(MAX_ITEM_QUANTITY);
  });
});
