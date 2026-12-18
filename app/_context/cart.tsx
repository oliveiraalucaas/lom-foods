"use client";

import {
  ReactNode,
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
} from "react";
import {
  CART_STORAGE_KEY,
  cartReducer,
  parseStoredCart,
} from "../_helpers/cart";
import { calculateOrderTotals, centsToNumber } from "../_helpers/pricing";
import type { CartProduct } from "../_types/product";

export type { CartProduct };

interface ICartContext {
  products: CartProduct[];
  subtotalPrice: number;
  totalPrice: number;
  totalDiscounts: number;
  deliveryFee: number;
  totalQuantity: number;
  /** Adiciona; se for de outro restaurante, substitui a sacola. */
  addProductToCart: (product: CartProduct) => void;
  decreaseProductQuantity: (productId: string) => void;
  increaseProductQuantity: (productId: string) => void;
  removeProductFromCart: (productId: string) => void;
  clearCart: () => void;
  replaceCart: (products: CartProduct[]) => void;
}

const noop = () => {};

export const CartContext = createContext<ICartContext>({
  products: [],
  subtotalPrice: 0,
  totalPrice: 0,
  totalDiscounts: 0,
  deliveryFee: 0,
  totalQuantity: 0,
  addProductToCart: noop,
  decreaseProductQuantity: noop,
  increaseProductQuantity: noop,
  removeProductFromCart: noop,
  clearCart: noop,
  replaceCart: noop,
});

export const CartProvider = ({ children }: { children: ReactNode }) => {
  const [products, dispatch] = useReducer(cartReducer, []);
  const hasLoaded = useRef(false);

  // Carrega a sacola salva depois de montar (evita diferença com o HTML do servidor).
  useEffect(() => {
    const stored = parseStoredCart(
      window.localStorage.getItem(CART_STORAGE_KEY),
    );
    if (stored.length > 0) dispatch({ type: "replace", products: stored });
    hasLoaded.current = true;
  }, []);

  useEffect(() => {
    if (!hasLoaded.current) return;
    try {
      if (products.length === 0) {
        window.localStorage.removeItem(CART_STORAGE_KEY);
      } else {
        window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(products));
      }
    } catch {
      // Armazenamento indisponível (modo privado, cota): a sacola segue em memória.
    }
  }, [products]);

  const addProductToCart = useCallback(
    (product: CartProduct) => dispatch({ type: "add", product }),
    [],
  );
  const increaseProductQuantity = useCallback(
    (productId: string) => dispatch({ type: "increase", productId }),
    [],
  );
  const decreaseProductQuantity = useCallback(
    (productId: string) => dispatch({ type: "decrease", productId }),
    [],
  );
  const removeProductFromCart = useCallback(
    (productId: string) => dispatch({ type: "remove", productId }),
    [],
  );
  const clearCart = useCallback(() => dispatch({ type: "clear" }), []);
  const replaceCart = useCallback(
    (newProducts: CartProduct[]) =>
      dispatch({ type: "replace", products: newProducts }),
    [],
  );

  const value = useMemo<ICartContext>(() => {
    // Mesma regra de cálculo usada pelo servidor ao criar o pedido.
    const totals = calculateOrderTotals(
      products,
      products[0]?.restaurant.deliveryFee ?? 0,
    );

    return {
      products,
      subtotalPrice: centsToNumber(totals.subtotalCents),
      totalPrice: centsToNumber(totals.totalCents),
      totalDiscounts: centsToNumber(totals.totalDiscountsCents),
      deliveryFee: centsToNumber(totals.deliveryFeeCents),
      totalQuantity: products.reduce((acc, item) => acc + item.quantity, 0),
      addProductToCart,
      increaseProductQuantity,
      decreaseProductQuantity,
      removeProductFromCart,
      clearCart,
      replaceCart,
    };
  }, [
    products,
    addProductToCart,
    increaseProductQuantity,
    decreaseProductQuantity,
    removeProductFromCart,
    clearCart,
    replaceCart,
  ]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};
