import type { Prisma } from "@/prisma/generated/client";
import { beforeEach, describe, expect, it } from "vitest";
import { createFixtures, db, Fixtures, resetDatabase } from "../helpers/db";

let f: Fixtures;

beforeEach(async () => {
  await resetDatabase();
  f = await createFixtures();
});

/** Espera violação de CHECK constraint (SQLSTATE 23514) com o nome dado. */
const expectCheckViolation = async (
  promise: Promise<unknown>,
  constraint: string,
) => {
  const error = await promise.then(
    () => null,
    (e: unknown) => e,
  );
  expect(error, `esperava violar ${constraint}`).not.toBeNull();
  const message = String((error as Error).message);
  expect(message).toContain(constraint);
};

const createOrderRow = (data: Partial<Prisma.OrderUncheckedCreateInput>) =>
  db.order.create({
    data: {
      userId: f.alice.id,
      restaurantId: f.restaurantA.id,
      deliveryFee: "5.00",
      deliveryTimeMinutes: 30,
      subtotalPrice: "30.00",
      totalDiscounts: "3.00",
      totalPrice: "32.00",
      ...data,
    },
  });

describe("integridade garantida pelo banco", () => {
  it("aceita um pedido consistente", async () => {
    await expect(createOrderRow({})).resolves.toBeTruthy();
  });

  it("recusa total diferente de subtotal - descontos + entrega", async () => {
    await expectCheckViolation(
      createOrderRow({ totalPrice: "0.01" }),
      "Order_totalPrice_check",
    );
  });

  it("recusa desconto maior que o subtotal", async () => {
    await expectCheckViolation(
      createOrderRow({
        subtotalPrice: "10.00",
        totalDiscounts: "20.00",
        totalPrice: "-5.00",
      }),
      "Order_totalDiscounts_check",
    );
  });

  it("recusa quantidade zero em item de pedido", async () => {
    const order = await createOrderRow({});
    await expectCheckViolation(
      db.orderProduct.create({
        data: {
          orderId: order.id,
          productId: f.burger.id,
          quantity: 0,
          unitPrice: "30.00",
          discountPercentage: 10,
        },
      }),
      "OrderProduct_quantity_check",
    );
  });

  it("recusa desconto de produto fora de 0 a 100", async () => {
    await expectCheckViolation(
      db.product.update({
        where: { id: f.burger.id },
        data: { discountPercentage: 101 },
      }),
      "Product_discountPercentage_check",
    );
  });

  it("recusa preço de produto negativo", async () => {
    await expectCheckViolation(
      db.product.update({
        where: { id: f.burger.id },
        data: { price: "-1.00" },
      }),
      "Product_price_check",
    );
  });

  it("recusa taxa de entrega negativa", async () => {
    await expectCheckViolation(
      db.restaurant.update({
        where: { id: f.restaurantA.id },
        data: { deliveryFee: "-1.00" },
      }),
      "Restaurant_deliveryFee_check",
    );
  });

  it("excluir um usuário remove os pedidos e favoritos dele (LGPD)", async () => {
    const order = await createOrderRow({});
    await db.orderProduct.create({
      data: {
        orderId: order.id,
        productId: f.burger.id,
        quantity: 1,
        unitPrice: "30.00",
        discountPercentage: 10,
      },
    });
    await db.userFavoriteRestaurant.create({
      data: { userId: f.alice.id, restaurantId: f.restaurantA.id },
    });

    await db.user.delete({ where: { id: f.alice.id } });

    expect(await db.order.count()).toBe(0);
    expect(await db.orderProduct.count()).toBe(0);
    expect(await db.userFavoriteRestaurant.count()).toBe(0);
    // O catálogo não é afetado.
    expect(await db.product.count()).toBe(3);
  });
});
