import { MAX_ITEM_QUANTITY } from "../_lib/schemas";
import type { CustomerOrder } from "../_types/order";
import type { CartProduct } from "../_types/product";

export type { CartProduct };

export const clampQuantity = (quantity: number): number =>
  Math.min(Math.max(Math.trunc(quantity) || 1, 1), MAX_ITEM_QUANTITY);

/**
 * Item da sacola só com os campos que ela usa. Copia campo a campo porque a
 * sacola é salva no navegador: um spread levaria junto o que viesse a mais.
 */
export const toCartProduct = (
  product: Omit<CartProduct, "quantity">,
  quantity: number,
): CartProduct => ({
  id: product.id,
  name: product.name,
  imageUrl: product.imageUrl,
  price: product.price,
  discountPercentage: product.discountPercentage,
  restaurantId: product.restaurantId,
  restaurant: {
    id: product.restaurant.id,
    deliveryFee: product.restaurant.deliveryFee,
    deliveryTimeMinutes: product.restaurant.deliveryTimeMinutes,
  },
  quantity: clampQuantity(quantity),
});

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
export const buildCartFromOrder = (order: CustomerOrder): CartProduct[] =>
  order.products
    .filter(({ product }) => product.restaurantId === order.restaurantId)
    .map(({ product, quantity }) =>
      toCartProduct({ ...product, restaurant: order.restaurant }, quantity),
    );

// ---------------------------------------------------------------------------
// Persistência no navegador
// ---------------------------------------------------------------------------

export const CART_STORAGE_KEY = "lom-foods:cart:v1";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

/** Valor em reais salvo como number ou, nas sacolas antigas, como string. */
type StoredMoney = number | string;

const isStoredMoney = (value: unknown): value is StoredMoney =>
  (typeof value === "number" ||
    (typeof value === "string" && value.trim() !== "")) &&
  Number.isFinite(Number(value));

type StoredCartProduct = Omit<CartProduct, "price" | "restaurant"> & {
  price: StoredMoney;
  restaurant: Omit<CartProduct["restaurant"], "deliveryFee"> & {
    deliveryFee: StoredMoney;
  };
};

const isStoredCartProduct = (value: unknown): value is StoredCartProduct =>
  isRecord(value) &&
  typeof value.id === "string" &&
  typeof value.name === "string" &&
  typeof value.imageUrl === "string" &&
  typeof value.restaurantId === "string" &&
  typeof value.discountPercentage === "number" &&
  typeof value.quantity === "number" &&
  isStoredMoney(value.price) &&
  isRecord(value.restaurant) &&
  value.restaurant.id === value.restaurantId &&
  isStoredMoney(value.restaurant.deliveryFee) &&
  typeof value.restaurant.deliveryTimeMinutes === "number";

/**
 * Lê a sacola salva. Qualquer dado inválido ou de mais de um restaurante
 * resulta em sacola vazia. Os preços salvos servem só para exibição: o
 * servidor recalcula tudo ao finalizar o pedido.
 *
 * Sacolas salvas por versões antigas têm preços em string e campos a mais
 * (ex.: o dono do restaurante): são convertidas, e os extras, descartados.
 */
export const parseStoredCart = (raw: string | null): CartProduct[] => {
  if (!raw) return [];

  try {
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data) || !data.every(isStoredCartProduct)) return [];

    const restaurantIds = new Set(data.map((item) => item.restaurantId));
    if (restaurantIds.size > 1) return [];

    const productIds = new Set(data.map((item) => item.id));
    if (productIds.size !== data.length) return [];

    return data.map((item) =>
      toCartProduct(
        {
          ...item,
          price: Number(item.price),
          restaurant: {
            ...item.restaurant,
            deliveryFee: Number(item.restaurant.deliveryFee),
          },
        },
        item.quantity,
      ),
    );
  } catch {
    return [];
  }
};
