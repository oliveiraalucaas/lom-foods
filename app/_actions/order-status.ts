"use server";

import { OrderStatus } from "@/prisma/generated/browser";
import { revalidatePath } from "next/cache";
import {
  canCustomerCancel,
  canTransitionOrderStatus,
} from "../_helpers/order-status";
import { db } from "../_lib/prisma";
import { consumeRateLimit, RATE_LIMITS } from "../_lib/rate-limit";
import { idSchema, updateOrderStatusSchema } from "../_lib/schemas";
import { getSessionUserId } from "../_lib/session";
import { ActionResult, fail, ok } from "./result";

const revalidateOrderPages = () => {
  revalidatePath("/dashboard");
  revalidatePath("/my-orders");
};

/**
 * Dono do restaurante muda o status de um pedido.
 *
 * - Só pedidos de restaurantes do usuário da sessão (outros "não existem").
 * - Só transições válidas (ver ORDER_STATUS_TRANSITIONS).
 * - Concorrência otimista: só grava se o status ainda for o lido.
 */
export const updateOrderStatus = async (
  input: unknown,
): Promise<ActionResult<{ status: OrderStatus }>> => {
  const userId = await getSessionUserId();
  if (!userId) return fail("UNAUTHENTICATED");

  const allowed = await consumeRateLimit(
    `order-status:${userId}`,
    RATE_LIMITS.updateOrderStatus,
  );
  if (!allowed) return fail("RATE_LIMITED");

  const parsed = updateOrderStatusSchema.safeParse(input);
  if (!parsed.success) return fail("INVALID_INPUT");
  const { orderId, status } = parsed.data;

  const order = await db.order.findUnique({
    where: { id: orderId },
    select: { status: true, restaurant: { select: { ownerId: true } } },
  });

  if (!order || order.restaurant.ownerId !== userId) {
    return fail("ORDER_NOT_FOUND");
  }

  if (!canTransitionOrderStatus(order.status, status)) {
    return fail("INVALID_STATUS_TRANSITION");
  }

  const updated = await db.order.updateMany({
    where: {
      id: orderId,
      status: order.status,
      restaurant: { ownerId: userId },
    },
    data: { status, statusUpdatedAt: new Date() },
  });

  if (updated.count === 0) return fail("ORDER_STATUS_CHANGED");

  revalidateOrderPages();
  return ok({ status });
};

/** Cliente cancela o próprio pedido enquanto ele ainda está só confirmado. */
export const cancelOwnOrder = async (
  orderId: unknown,
): Promise<ActionResult<{ status: OrderStatus }>> => {
  const userId = await getSessionUserId();
  if (!userId) return fail("UNAUTHENTICATED");

  const allowed = await consumeRateLimit(
    `order-status:${userId}`,
    RATE_LIMITS.updateOrderStatus,
  );
  if (!allowed) return fail("RATE_LIMITED");

  const parsed = idSchema.safeParse(orderId);
  if (!parsed.success) return fail("INVALID_INPUT");

  const order = await db.order.findFirst({
    where: { id: parsed.data, userId },
    select: { status: true },
  });
  if (!order) return fail("ORDER_NOT_FOUND");
  if (!canCustomerCancel(order.status)) {
    return fail("INVALID_STATUS_TRANSITION");
  }

  const updated = await db.order.updateMany({
    where: { id: parsed.data, userId, status: order.status },
    data: { status: "CANCELED", statusUpdatedAt: new Date() },
  });
  if (updated.count === 0) return fail("ORDER_STATUS_CHANGED");

  revalidateOrderPages();
  return ok({ status: "CANCELED" });
};
