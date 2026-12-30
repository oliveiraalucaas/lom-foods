import type { Prisma } from "@/prisma/generated/client";
import type { ProductCard, RestaurantCard } from "../_types/product";

/**
 * Campos públicos de restaurante e produto. Tudo que vai para componentes
 * client passa por aqui: o que não está no select (ex.: `ownerId`) não sai do
 * servidor, e os `Decimal` viram number.
 */
export const restaurantCardSelect = {
  id: true,
  name: true,
  imageUrl: true,
  deliveryFee: true,
  deliveryTimeMinutes: true,
} satisfies Prisma.RestaurantSelect;

export const productCardSelect = {
  id: true,
  name: true,
  imageUrl: true,
  price: true,
  discountPercentage: true,
  restaurant: { select: { name: true } },
} satisfies Prisma.ProductSelect;

export const toRestaurantCard = (
  restaurant: Prisma.RestaurantGetPayload<{
    select: typeof restaurantCardSelect;
  }>,
): RestaurantCard => ({
  ...restaurant,
  deliveryFee: Number(restaurant.deliveryFee),
});

export const toProductCard = (
  product: Prisma.ProductGetPayload<{ select: typeof productCardSelect }>,
): ProductCard => ({ ...product, price: Number(product.price) });
