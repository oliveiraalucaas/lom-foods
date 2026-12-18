import { db } from "../_lib/prisma";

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

  return db.userFavoriteRestaurant.findMany({
    where: { userId },
    include: { restaurant: true },
    orderBy: { createdAt: "desc" },
  });
};
