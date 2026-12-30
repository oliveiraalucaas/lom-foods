import type { OrderStatus } from "@/prisma/generated/browser";
import type { CartProduct, RestaurantCard } from "./product";

/** Pedido na tela "Meus Pedidos" (com o necessário para refazer o pedido). */
export interface CustomerOrder {
  id: string;
  status: OrderStatus;
  totalPrice: number;
  restaurantId: string;
  restaurant: RestaurantCard;
  products: {
    id: string;
    quantity: number;
    /** Dados atuais do produto, não os do momento do pedido. */
    product: Omit<CartProduct, "restaurant" | "quantity">;
  }[];
  review: { rating: number } | null;
}
