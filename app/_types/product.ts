import type { Prisma } from "@/prisma/generated/client";

/** Produto com o nome do restaurante (listas e cards). */
export type ProductWithRestaurantName = Prisma.ProductGetPayload<{
  include: { restaurant: { select: { name: true } } };
}>;

/** Produto com o restaurante completo (página de produto). */
export type ProductWithRestaurant = Prisma.ProductGetPayload<{
  include: { restaurant: true };
}>;

/** Dados do restaurante que a sacola precisa. */
export type CartRestaurant = Prisma.RestaurantGetPayload<{
  select: { id: true; deliveryFee: true; deliveryTimeMinutes: true };
}>;

export interface CartProduct extends Prisma.ProductGetPayload<{
  include: {
    restaurant: {
      select: { id: true; deliveryFee: true; deliveryTimeMinutes: true };
    };
  };
}> {
  quantity: number;
}
