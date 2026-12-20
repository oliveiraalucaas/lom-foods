import { Restaurant } from "@/prisma/generated/browser";
import { db } from "../_lib/prisma";
import { consumeRateLimit, RATE_LIMITS } from "../_lib/rate-limit";
import { getClientIp } from "../_lib/request";
import { MAX_SEARCH_RESULTS, searchSchema } from "../_lib/schemas";

export type RestaurantSearchResult =
  | { status: "ok"; term: string; restaurants: Restaurant[] }
  | { status: "invalid" }
  | { status: "rate_limited" };

/** Busca restaurantes pelo nome (com validação e limite por IP). */
export const searchRestaurants = async (
  search: unknown,
): Promise<RestaurantSearchResult> => {
  const parsed = searchSchema.safeParse(search);
  if (!parsed.success) return { status: "invalid" };

  const ip = await getClientIp();
  if (!(await consumeRateLimit(`search:${ip}`, RATE_LIMITS.search))) {
    return { status: "rate_limited" };
  }

  const restaurants = await db.restaurant.findMany({
    where: { name: { contains: parsed.data, mode: "insensitive" } },
    orderBy: { name: "asc" },
    take: MAX_SEARCH_RESULTS,
  });

  return { status: "ok", term: parsed.data, restaurants };
};
