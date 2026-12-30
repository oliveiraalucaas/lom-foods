import { db } from "../_lib/prisma";
import { restaurantCardSelect, toRestaurantCard } from "./cards";

/**
 * Favoritos de um usuário. Sem usuário, retorna lista vazia.
 *
 * Importante: no Prisma, `where: { userId: undefined }` IGNORA o filtro e
 * retornaria os favoritos de todos os usuários. Por isso a checagem explícita.
 */
export const getUserFavoriteRestaurants = async (
  userId: string | null | undefined,
) => {
  if (!userId) return [];

  return db.userFavoriteRestaurant.findMany({ where: { userId } });
};

export const getUserFavoriteRestaurantsWithRestaurant = async (
  userId: string | null | undefined,
) => {
  if (!userId) return [];

  const favorites = await db.userFavoriteRestaurant.findMany({
    where: { userId },
    select: {
      restaurantId: true,
      restaurant: { select: restaurantCardSelect },
    },
    orderBy: { createdAt: "desc" },
  });

  return favorites.map(({ restaurantId, restaurant }) => ({
    restaurantId,
    restaurant: toRestaurantCard(restaurant),
  }));
};
