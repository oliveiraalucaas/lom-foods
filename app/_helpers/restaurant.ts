import type { UserFavoriteRestaurant } from "@/prisma/generated/browser";

export type FavoriteRef = Pick<UserFavoriteRestaurant, "restaurantId">;

export const isRestaurantFavorited = (
  restaurantId: string,
  userFavoriteRestaurants: FavoriteRef[],
) => userFavoriteRestaurants?.some((fav) => fav.restaurantId === restaurantId);
