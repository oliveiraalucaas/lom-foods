import type { Prisma } from "@/prisma/generated/client";
import { MAX_ITEM_QUANTITY } from "../_lib/schemas";
import type { CartProduct } from "../_types/product";

export type { CartProduct };

export type OrderWithProducts = Prisma.OrderGetPayload<{
  include: {
    restaurant: true;
    products: { include: { product: true } };
  };
}>;

export const clampQuantity = (quantity: number): number =>
  Math.min(Math.max(Math.trunc(quantity) || 1, 1), MAX_ITEM_QUANTITY);

/** A sacola tem itens de um restaurante diferente do informado? */
export const hasProductsFromOtherRestaurant = (
  cart: CartProduct[],
  restaurantId: string,
): boolean => cart.some((item) => item.restaurantId !== restaurantId);

export type CartAction =
  | { type: "add"; product: CartProduct }
  | { type: "increase"; productId: string }
  | { type: "decrease"; productId: string }
  | { type: "remove"; productId: string }
  | { type: "replace"; products: CartProduct[] }
  | { type: "clear" };

/**
 * Regras da sacola:
 * - Só um restaurante por vez: adicionar produto de outro restaurante
 *   substitui a sacola (a interface pede confirmação antes).
 * - Produto repetido soma a quantidade.
 * - Quantidade por item sempre entre 1 e MAX_ITEM_QUANTITY.
 */
export const cartReducer = (
  state: CartProduct[],
  action: CartAction,
): CartProduct[] => {
  switch (action.type) {
    case "add": {
      const { product } = action;
      const base = hasProductsFromOtherRestaurant(state, product.restaurantId)
        ? []
        : state;
      const existing = base.find((item) => item.id === product.id);

      if (!existing) {
        return [
          ...base,
          { ...product, quantity: clampQuantity(product.quantity) },
        ];
      }

      return base.map((item) =>
        item.id === product.id
          ? {
              ...item,
              quantity: clampQuantity(item.quantity + product.quantity),
            }
          : item,
      );
    }

    case "increase":
    case "decrease": {
      const delta = action.type === "increase" ? 1 : -1;
      return state.map((item) =>
        item.id === action.productId
          ? { ...item, quantity: clampQuantity(item.quantity + delta) }
          : item,
      );
    }

    case "remove":
      return state.filter((item) => item.id !== action.productId);

    case "replace":
      return action.products.map((item) => ({
        ...item,
        quantity: clampQuantity(item.quantity),
      }));

    case "clear":
      return [];
  }
};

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
      quantity: clampQuantity(quantity),
    }));

// ---------------------------------------------------------------------------
// Persistência no navegador
// ---------------------------------------------------------------------------

export const CART_STORAGE_KEY = "lom-foods:cart:v1";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const isCartProduct = (value: unknown): value is CartProduct =>
  isRecord(value) &&
  typeof value.id === "string" &&
  typeof value.name === "string" &&
  typeof value.imageUrl === "string" &&
  typeof value.restaurantId === "string" &&
  typeof value.discountPercentage === "number" &&
  typeof value.quantity === "number" &&
  (typeof value.price === "string" || typeof value.price === "number") &&
  isRecord(value.restaurant) &&
  value.restaurant.id === value.restaurantId;

/**
 * Lê a sacola salva. Qualquer dado inválido ou de mais de um restaurante
 * resulta em sacola vazia. Os preços salvos servem só para exibição: o
 * servidor recalcula tudo ao finalizar o pedido.
 */
export const parseStoredCart = (raw: string | null): CartProduct[] => {
  if (!raw) return [];

  try {
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data) || !data.every(isCartProduct)) return [];

    const restaurantIds = new Set(data.map((item) => item.restaurantId));
    if (restaurantIds.size > 1) return [];

    const productIds = new Set(data.map((item) => item.id));
    if (productIds.size !== data.length) return [];

    return cartReducer([], { type: "replace", products: data });
  } catch {
    return [];
  }
};
