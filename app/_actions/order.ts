"use server";

import { OrderStatus } from "@/prisma/generated/browser";
import { revalidatePath } from "next/cache";
import {
  calculateOrderTotals,
  centsToDecimalString,
} from "../_helpers/pricing";
import { db } from "../_lib/prisma";
import { consumeRateLimit, RATE_LIMITS } from "../_lib/rate-limit";
import { createOrderSchema } from "../_lib/schemas";
import { getSessionUserId } from "../_lib/session";
import { ActionResult, fail, ok } from "./result";

/**
 * Cria um pedido para o usuário da sessão.
 *
 * O cliente envia apenas o restaurante e os itens (produto + quantidade).
 * Preços, descontos, taxa de entrega, totais, status e dono do pedido são
 * definidos aqui, a partir do banco.
 */
export const createOrder = async (
  input: unknown,
): Promise<ActionResult<{ orderId: string }>> => {
  const userId = await getSessionUserId();
  if (!userId) return fail("UNAUTHENTICATED");

  if (!(await consumeRateLimit(`order:${userId}`, RATE_LIMITS.createOrder))) {
    return fail("RATE_LIMITED");
  }

  const parsed = createOrderSchema.safeParse(input);
  if (!parsed.success) return fail("INVALID_INPUT");

  const { restaurantId, items } = parsed.data;

  const result = await db.$transaction(async (tx) => {
    const restaurant = await tx.restaurant.findUnique({
      where: { id: restaurantId },
      select: { id: true, deliveryFee: true, deliveryTimeMinutes: true },
    });
    if (!restaurant) return fail<{ orderId: string }>("RESTAURANT_NOT_FOUND");

    const products = await tx.product.findMany({
      where: { id: { in: items.map((item) => item.productId) } },
      select: {
        id: true,
        price: true,
        discountPercentage: true,
        restaurantId: true,
      },
    });
    if (products.length !== items.length) {
      return fail<{ orderId: string }>("PRODUCT_NOT_FOUND");
    }
    if (products.some((product) => product.restaurantId !== restaurant.id)) {
      return fail<{ orderId: string }>("PRODUCT_FROM_OTHER_RESTAURANT");
    }

    const productsById = new Map(products.map((p) => [p.id, p]));
    const lines = items.map((item) => {
      const product = productsById.get(item.productId)!;
      return {
        productId: product.id,
        quantity: item.quantity,
        price: product.price,
        discountPercentage: product.discountPercentage,
      };
    });

    const totals = calculateOrderTotals(lines, restaurant.deliveryFee);

    const order = await tx.order.create({
      data: {
        userId,
        restaurantId: restaurant.id,
        status: OrderStatus.CONFIRMED,
        deliveryTimeMinutes: restaurant.deliveryTimeMinutes,
        deliveryFee: centsToDecimalString(totals.deliveryFeeCents),
        subtotalPrice: centsToDecimalString(totals.subtotalCents),
        totalDiscounts: centsToDecimalString(totals.totalDiscountsCents),
        totalPrice: centsToDecimalString(totals.totalCents),
        products: {
          createMany: {
            data: lines.map((line) => ({
              productId: line.productId,
              quantity: line.quantity,
              unitPrice: line.price,
              discountPercentage: line.discountPercentage,
            })),
          },
        },
      },
      select: { id: true },
    });

    return ok({ orderId: order.id });
  });

  if (result.success) revalidatePath("/my-orders");

  return result;
};
