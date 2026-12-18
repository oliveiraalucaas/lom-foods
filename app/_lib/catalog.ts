import { db } from "./prisma";

/**
 * Categorias com destaque na interface (banners e sugestões).
 * Os nomes ficam num único lugar; se a categoria não existir no banco,
 * a interface simplesmente não mostra o destaque.
 */
export const FEATURED_CATEGORY_NAMES = {
  pizzas: "Pizzas",
  burgers: "Hambúrgueres",
  juices: "Sucos",
} as const;

export const findCategoryIdByName = async (
  name: string,
): Promise<string | null> => {
  const category = await db.category.findFirst({
    where: { name },
    select: { id: true },
  });
  return category?.id ?? null;
};
