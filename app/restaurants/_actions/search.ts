"use server";

import { db } from "@/app/_lib/prisma";
import { MAX_SEARCH_RESULTS, searchSchema } from "@/app/_lib/schemas";

export const searchForRestaurants = async (search: unknown) => {
  const parsed = searchSchema.safeParse(search);
  if (!parsed.success) return [];

  return db.restaurant.findMany({
    where: {
      name: {
        contains: parsed.data,
        mode: "insensitive",
      },
    },
    orderBy: { name: "asc" },
    take: MAX_SEARCH_RESULTS,
  });
};
