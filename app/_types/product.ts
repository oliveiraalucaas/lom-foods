/**
 * Formatos que chegam ao navegador. São tipos simples de propósito: os tipos
 * do Prisma têm `Decimal` (que vira string ao passar do servidor para o client)
 * e campos internos, como o dono do restaurante. A conversão fica em
 * `_data/cards.ts`.
 */

/** Restaurante em listas e cards. */
export interface RestaurantCard {
  id: string;
  name: string;
  imageUrl: string;
  deliveryFee: number;
  deliveryTimeMinutes: number;
}

/** Produto com o nome do restaurante (listas e cards). */
export interface ProductCard {
  id: string;
  name: string;
  imageUrl: string;
  price: number;
  discountPercentage: number;
  restaurant: { name: string };
}

/** Produto na página de produto. */
export interface ProductDetail {
  id: string;
  name: string;
  description: string;
  imageUrl: string;
  price: number;
  discountPercentage: number;
  restaurantId: string;
  restaurant: RestaurantCard;
}

/** Dados do restaurante que a sacola precisa. */
export type CartRestaurant = Pick<
  RestaurantCard,
  "id" | "deliveryFee" | "deliveryTimeMinutes"
>;

export interface CartProduct {
  id: string;
  name: string;
  imageUrl: string;
  price: number;
  discountPercentage: number;
  restaurantId: string;
  restaurant: CartRestaurant;
  quantity: number;
}
