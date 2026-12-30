import { db } from "../_lib/prisma";
import type { CustomerOrder } from "../_types/order";
import { restaurantCardSelect, toRestaurantCard } from "./cards";

/** Pedidos do usuário, do mais novo para o mais antigo. */
export const getCustomerOrders = async (
  userId: string,
): Promise<CustomerOrder[]> => {
  const orders = await db.order.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      status: true,
      totalPrice: true,
      restaurantId: true,
      restaurant: { select: restaurantCardSelect },
      products: {
        select: {
          id: true,
          quantity: true,
          product: {
            select: {
              id: true,
              name: true,
              imageUrl: true,
              price: true,
              discountPercentage: true,
              restaurantId: true,
            },
          },
        },
      },
      review: { select: { rating: true } },
    },
  });

  return orders.map((order) => ({
    ...order,
    totalPrice: Number(order.totalPrice),
    restaurant: toRestaurantCard(order.restaurant),
    products: order.products.map((item) => ({
      ...item,
      product: { ...item.product, price: Number(item.product.price) },
    })),
  }));
};
