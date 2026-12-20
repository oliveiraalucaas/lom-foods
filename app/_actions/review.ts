"use server";

import { Prisma } from "@/prisma/generated/client";
import { revalidatePath } from "next/cache";
import { canReviewOrder } from "../_helpers/order-status";
import { db } from "../_lib/prisma";
import { consumeRateLimit, RATE_LIMITS } from "../_lib/rate-limit";
import { createReviewSchema } from "../_lib/schemas";
import { getSessionUserId } from "../_lib/session";
import { ActionResult, fail, ok } from "./result";

/**
 * Avalia um pedido. Regras:
 * - só o dono do pedido;
 * - só pedido concluído;
 * - uma avaliação por pedido (garantido também por índice único no banco).
 */
export const createReview = async (
  input: unknown,
): Promise<ActionResult<{ reviewId: string }>> => {
  const userId = await getSessionUserId();
  if (!userId) return fail("UNAUTHENTICATED");

  const allowed = await consumeRateLimit(
    `review:${userId}`,
    RATE_LIMITS.createReview,
  );
  if (!allowed) return fail("RATE_LIMITED");

  const parsed = createReviewSchema.safeParse(input);
  if (!parsed.success) return fail("INVALID_INPUT");
  const { orderId, rating, comment } = parsed.data;

  const order = await db.order.findFirst({
    where: { id: orderId, userId },
    select: { status: true, restaurantId: true },
  });
  if (!order) return fail("ORDER_NOT_FOUND");
  if (!canReviewOrder(order.status)) return fail("ORDER_NOT_COMPLETED");

  try {
    const review = await db.review.create({
      data: {
        orderId,
        userId,
        restaurantId: order.restaurantId,
        rating,
        comment: comment ?? null,
      },
      select: { id: true },
    });

    revalidatePath(`/restaurants/${order.restaurantId}`);
    revalidatePath("/my-orders");
    return ok({ reviewId: review.id });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return fail("ALREADY_REVIEWED");
    }
    throw error;
  }
};
