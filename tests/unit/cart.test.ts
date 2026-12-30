import { describe, expect, it } from "vitest";
import {
  buildCartFromOrder,
  CartProduct,
  cartReducer,
  clampQuantity,
  hasProductsFromOtherRestaurant,
  parseStoredCart,
  toCartProduct,
} from "@/app/_helpers/cart";
import { MAX_ITEM_QUANTITY } from "@/app/_lib/schemas";
import type { CustomerOrder } from "@/app/_types/order";

const product = (id: string, restaurantId: string) => ({
  id,
  name: `Produto ${id}`,
  imageUrl: "https://example.com/p.png",
  price: 10,
  discountPercentage: 0,
  restaurantId,
});

const order = (
  items: { product: ReturnType<typeof product>; quantity: number }[],
): CustomerOrder => ({
  id: "order-1",
  restaurantId: "rest-a",
  restaurant: {
    id: "rest-a",
    name: "Restaurante A",
    imageUrl: "https://example.com/a.png",
    deliveryFee: 5,
    deliveryTimeMinutes: 30,
  },
  totalPrice: 0,
  status: "CONFIRMED",
  products: items.map(({ product, quantity }, i) => ({
    id: `item-${i}`,
    product,
    quantity,
  })),
  review: null,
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
    expect(cart[0]?.restaurant.deliveryFee).toBe(5);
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
    deliveryFee: 5,
    deliveryTimeMinutes: 30,
  },
  quantity,
});

describe("toCartProduct", () => {
  it("leva para a sacola só os campos que ela usa", () => {
    const { quantity: _quantity, ...base } = item("p1", "rest-a");
    const withExtras = {
      ...base,
      description: "não vai para a sacola",
      restaurant: { ...base.restaurant, name: "A", ownerId: "user-dono" },
    };

    expect(toCartProduct(withExtras, 2)).toEqual(item("p1", "rest-a", 2));
  });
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

  it("restaura uma sacola válida", () => {
    const saved = [item("p1", "rest-a", 2)];
    expect(parseStoredCart(stored(saved))).toEqual(saved);
  });

  it("sacola antiga: converte preços em string e descarta campos a mais", () => {
    const saved = item("p1", "rest-a", 2);
    const legacy = {
      ...saved,
      price: "10",
      description: "x",
      createdAt: "2026-01-01T00:00:00.000Z",
      restaurant: {
        ...saved.restaurant,
        deliveryFee: "5",
        name: "Restaurante A",
        ownerId: "user-dono",
      },
    };

    expect(parseStoredCart(stored([legacy]))).toEqual([saved]);
  });

  it.each([
    ["vazio", null],
    ["JSON inválido", "{oops"],
    ["não é lista", stored({ id: "p1" })],
    ["item sem campos", stored([{ id: "p1" }])],
    ["preço vazio", stored([{ ...item("p1", "rest-a"), price: "" }])],
    ["preço não numérico", stored([{ ...item("p1", "rest-a"), price: "x" }])],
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
