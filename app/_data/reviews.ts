import { db } from "../_lib/prisma";

export interface RestaurantRating {
  /** Média com uma casa decimal (ex.: 4.3). */
  average: number;
  count: number;
}

export type RestaurantRatings = Record<string, RestaurantRating>;

/** Média e quantidade de avaliações de vários restaurantes numa consulta. */
export const getRestaurantRatings = async (
  restaurantIds: string[],
): Promise<RestaurantRatings> => {
  if (restaurantIds.length === 0) return {};

  const groups = await db.review.groupBy({
    by: ["restaurantId"],
    where: { restaurantId: { in: restaurantIds } },
    _avg: { rating: true },
    _count: { _all: true },
  });

  return Object.fromEntries(
    groups.map((group) => [
      group.restaurantId,
      {
        average: Math.round((group._avg.rating ?? 0) * 10) / 10,
        count: group._count._all,
      },
    ]),
  );
};

/** Primeiro nome apenas: avaliações são públicas. */
export const publicReviewerName = (name: string | null | undefined) =>
  name?.trim().split(/\s+/)[0] || "Cliente";

export const getRecentReviews = async (restaurantId: string, take = 5) => {
  const reviews = await db.review.findMany({
    where: { restaurantId },
    orderBy: { createdAt: "desc" },
    take,
    select: {
      id: true,
      rating: true,
      comment: true,
      createdAt: true,
      user: { select: { name: true } },
    },
  });

  return reviews.map(({ user, ...review }) => ({
    ...review,
    reviewerName: publicReviewerName(user.name),
  }));
};
