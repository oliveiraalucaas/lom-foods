import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/app/_lib/session", () => ({ getSessionUserId: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { createOrder } from "@/app/_actions/order";
import { createFixtures, db, Fixtures, resetDatabase } from "../helpers/db";
import { loginAs } from "../helpers/mocks";

let f: Fixtures;

beforeEach(async () => {
  await resetDatabase();
  f = await createFixtures();
  loginAs(f.alice.id);
});

const validInput = () => ({
  restaurantId: f.restaurantA.id,
  items: [
    { productId: f.burger.id, quantity: 2 },
    { productId: f.fries.id, quantity: 3 },
  ],
});

describe("createOrder: autenticação e dono do pedido", () => {
  it("recusa usuário não autenticado e não cria pedido", async () => {
    loginAs(null);

    const result = await createOrder(validInput());

    expect(result).toEqual({ success: false, error: "UNAUTHENTICATED" });
    expect(await db.order.count()).toBe(0);
  });

  it("cria o pedido para o usuário da sessão", async () => {
    const result = await createOrder(validInput());

    expect(result.success).toBe(true);
    const orders = await db.order.findMany();
    expect(orders).toHaveLength(1);
    expect(orders[0]?.userId).toBe(f.alice.id);
  });

  it("recusa campos extras do cliente (userId, totais, status)", async () => {
    const result = await createOrder({
      ...validInput(),
      userId: f.bob.id,
      totalPrice: 0.01,
      status: "COMPLETED",
    });

    expect(result).toEqual({ success: false, error: "INVALID_INPUT" });
    expect(await db.order.count()).toBe(0);
  });
});

describe("createOrder: valores calculados no servidor", () => {
  it("calcula subtotal, descontos, entrega e total a partir do banco", async () => {
    const result = await createOrder(validInput());
    expect(result.success).toBe(true);

    const order = await db.order.findFirstOrThrow();
    expect(order.subtotalPrice.toFixed(2)).toBe("113.70");
    expect(order.totalDiscounts.toFixed(2)).toBe("9.76");
    expect(order.deliveryFee.toFixed(2)).toBe("5.00");
    expect(order.totalPrice.toFixed(2)).toBe("108.94");
    expect(order.deliveryTimeMinutes).toBe(30);
    expect(order.status).toBe("CONFIRMED");
  });

  it("guarda preço e desconto de cada item no momento do pedido", async () => {
    await createOrder(validInput());

    // Mudança de preço depois do pedido não altera o histórico.
    await db.product.update({
      where: { id: f.burger.id },
      data: { price: "99.00", discountPercentage: 50 },
    });

    const item = await db.orderProduct.findFirstOrThrow({
      where: { productId: f.burger.id },
    });
    expect(item.quantity).toBe(2);
    expect(item.unitPrice.toFixed(2)).toBe("30.00");
    expect(item.discountPercentage).toBe(10);
  });
});

describe("createOrder: regras do carrinho", () => {
  it("recusa produto de outro restaurante", async () => {
    const result = await createOrder({
      restaurantId: f.restaurantA.id,
      items: [
        { productId: f.burger.id, quantity: 1 },
        { productId: f.otherRestaurantProduct.id, quantity: 1 },
      ],
    });

    expect(result).toEqual({
      success: false,
      error: "PRODUCT_FROM_OTHER_RESTAURANT",
    });
    expect(await db.order.count()).toBe(0);
  });

  it("recusa produto inexistente", async () => {
    const result = await createOrder({
      restaurantId: f.restaurantA.id,
      items: [
        { productId: f.burger.id, quantity: 1 },
        { productId: crypto.randomUUID(), quantity: 1 },
      ],
    });

    expect(result).toEqual({ success: false, error: "PRODUCT_NOT_FOUND" });
  });

  it("recusa restaurante inexistente", async () => {
    const result = await createOrder({
      restaurantId: crypto.randomUUID(),
      items: [{ productId: f.burger.id, quantity: 1 }],
    });

    expect(result).toEqual({ success: false, error: "RESTAURANT_NOT_FOUND" });
  });

  it.each([
    ["zero", 0],
    ["negativa", -1],
    ["fracionada", 1.5],
    ["acima do limite", 100],
  ])("recusa quantidade %s", async (_label, quantity) => {
    const result = await createOrder({
      restaurantId: f.restaurantA.id,
      items: [{ productId: f.burger.id, quantity }],
    });

    expect(result).toEqual({ success: false, error: "INVALID_INPUT" });
    expect(await db.order.count()).toBe(0);
  });

  it("recusa pedido vazio", async () => {
    const result = await createOrder({
      restaurantId: f.restaurantA.id,
      items: [],
    });

    expect(result).toEqual({ success: false, error: "INVALID_INPUT" });
  });

  it("recusa o mesmo produto repetido em duas linhas", async () => {
    const result = await createOrder({
      restaurantId: f.restaurantA.id,
      items: [
        { productId: f.burger.id, quantity: 1 },
        { productId: f.burger.id, quantity: 2 },
      ],
    });

    expect(result).toEqual({ success: false, error: "INVALID_INPUT" });
  });
});
