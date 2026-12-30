import { db } from "../_lib/prisma";
import { consumeRateLimit, RATE_LIMITS } from "../_lib/rate-limit";
import { getClientIp } from "../_lib/request";
import { MAX_SEARCH_RESULTS, searchSchema } from "../_lib/schemas";
import type { RestaurantCard } from "../_types/product";
import {
  productCardSelect,
  restaurantCardSelect,
  toProductCard,
  toRestaurantCard,
} from "./cards";

export type RestaurantSearchResult =
  | { status: "ok"; term: string; restaurants: RestaurantCard[] }
  | { status: "invalid" }
  | { status: "rate_limited" };

/** Restaurantes para as listas de recomendados (todos, se não houver limite). */
export const getRestaurants = async (
  take?: number,
): Promise<RestaurantCard[]> => {
  const restaurants = await db.restaurant.findMany({
    take,
    select: restaurantCardSelect,
  });

  return restaurants.map(toRestaurantCard);
};

/** Restaurante com o cardápio: destaques e produtos dele por categoria. */
export const getRestaurantMenu = async (restaurantId: string) => {
  const restaurant = await db.restaurant.findUnique({
    where: { id: restaurantId },
    select: {
      ...restaurantCardSelect,
      categories: {
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          name: true,
          products: { where: { restaurantId }, select: productCardSelect },
        },
      },
      products: { take: 10, select: productCardSelect },
    },
  });
  if (!restaurant) return null;

  const { categories, products, ...card } = restaurant;

  return {
    restaurant: toRestaurantCard(card),
    featuredProducts: products.map(toProductCard),
    categories: categories.map((category) => ({
      ...category,
      products: category.products.map(toProductCard),
    })),
  };
};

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
    select: restaurantCardSelect,
  });

  return {
    status: "ok",
    term: parsed.data,
    restaurants: restaurants.map(toRestaurantCard),
  };
};
