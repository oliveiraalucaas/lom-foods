import { FEATURED_CATEGORY_NAMES } from "../_lib/catalog";
import { db } from "../_lib/prisma";
import type { ProductCard, ProductDetail } from "../_types/product";
import {
  productCardSelect,
  restaurantCardSelect,
  toProductCard,
  toRestaurantCard,
} from "./cards";

/** Produtos com desconto (seção "Pedidos Recomendados"). */
export const getDiscountedProducts = async (
  take: number,
): Promise<ProductCard[]> => {
  const products = await db.product.findMany({
    where: { discountPercentage: { gt: 0 } },
    take,
    select: productCardSelect,
  });

  return products.map(toProductCard);
};

/** Categoria com todos os produtos dela. */
export const getCategoryWithProducts = async (categoryId: string) => {
  const category = await db.category.findUnique({
    where: { id: categoryId },
    select: { name: true, products: { select: productCardSelect } },
  });
  if (!category) return null;

  return { ...category, products: category.products.map(toProductCard) };
};

/** Produto e sugestões: sucos do mesmo restaurante (sem repetir o produto). */
export const getProductPage = async (
  productId: string,
): Promise<{ product: ProductDetail; juices: ProductCard[] } | null> => {
  const product = await db.product.findUnique({
    where: { id: productId },
    select: {
      id: true,
      name: true,
      description: true,
      imageUrl: true,
      price: true,
      discountPercentage: true,
      restaurantId: true,
      restaurant: { select: restaurantCardSelect },
    },
  });
  if (!product) return null;

  const juices = await db.product.findMany({
    where: {
      id: { not: product.id },
      restaurantId: product.restaurantId,
      category: { name: FEATURED_CATEGORY_NAMES.juices },
    },
    select: productCardSelect,
    take: 10,
  });

  return {
    product: {
      ...product,
      price: Number(product.price),
      restaurant: toRestaurantCard(product.restaurant),
    },
    juices: juices.map(toProductCard),
  };
};
