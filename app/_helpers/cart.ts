import { Prisma } from "@prisma/client";
import type { CartProduct } from "../_context/cart";
import { MAX_ITEM_QUANTITY } from "../_lib/schemas";

export type OrderWithProducts = Prisma.OrderGetPayload<{
  include: {
    restaurant: true;
    products: { include: { product: true } };
  };
}>;

/**
 * Monta a sacola para "Refazer pedido".
 *
 * - A sacola resultante SUBSTITUI a atual (nunca mistura restaurantes).
 * - Usa os dados atuais do produto (o preço final é recalculado no servidor).
 * - Ignora produtos que não pertencem mais ao restaurante do pedido.
 * - Respeita o limite de quantidade por item.
 */
export const buildCartFromOrder = (order: OrderWithProducts): CartProduct[] =>
  order.products
    .filter(({ product }) => product.restaurantId === order.restaurantId)
    .map(({ product, quantity }) => ({
      ...product,
      restaurant: {
        id: order.restaurant.id,
        deliveryFee: order.restaurant.deliveryFee,
        deliveryTimeMinutes: order.restaurant.deliveryTimeMinutes,
      },
      quantity: Math.min(Math.max(quantity, 1), MAX_ITEM_QUANTITY),
    }));
