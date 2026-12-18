"use server";

import { revalidatePath } from "next/cache";
import { db } from "../_lib/prisma";
import { consumeRateLimit, RATE_LIMITS } from "../_lib/rate-limit";
import { idSchema } from "../_lib/schemas";
import { getSessionUserId } from "../_lib/session";
import { ActionResult, fail, ok } from "./result";

/**
 * Favorita ou desfavorita um restaurante para o usuário da sessão.
 * O usuário vem sempre da sessão, nunca do cliente.
 */
export const toggleFavoriteRestaurant = async (
  restaurantId: unknown,
): Promise<ActionResult<{ isFavorite: boolean }>> => {
  const userId = await getSessionUserId();
  if (!userId) return fail("UNAUTHENTICATED");

  const allowed = await consumeRateLimit(
    `favorite:${userId}`,
    RATE_LIMITS.toggleFavorite,
  );
  if (!allowed) return fail("RATE_LIMITED");

  const parsed = idSchema.safeParse(restaurantId);
  if (!parsed.success) return fail("INVALID_INPUT");

  const restaurant = await db.restaurant.findUnique({
    where: { id: parsed.data },
    select: { id: true },
  });
  if (!restaurant) return fail("RESTAURANT_NOT_FOUND");

  const key = { userId, restaurantId: restaurant.id };

  const removed = await db.userFavoriteRestaurant.deleteMany({ where: key });
  let isFavorite = false;

  if (removed.count === 0) {
    // upsert evita erro se dois cliques chegarem ao mesmo tempo.
    await db.userFavoriteRestaurant.upsert({
      where: { userId_restaurantId: key },
      create: key,
      update: {},
    });
    isFavorite = true;
  }

  revalidatePath("/", "layout");

  return ok({ isFavorite });
};
