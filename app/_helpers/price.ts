import { calculateLineTotalCents, centsToNumber, DecimalLike } from "./pricing";

interface PriceFields {
  price: DecimalLike;
  discountPercentage: number;
}

/** Preço unitário com desconto (mesma regra de arredondamento do pedido). */
export const calculateProductTotalPrice = (product: PriceFields): number =>
  centsToNumber(
    calculateLineTotalCents({
      price: product.price,
      discountPercentage: product.discountPercentage,
      quantity: 1,
    }),
  );

/** Total de um item da sacola (com desconto). */
export const calculateCartItemTotal = (
  product: PriceFields & { quantity: number },
): number =>
  centsToNumber(
    calculateLineTotalCents({
      price: product.price,
      discountPercentage: product.discountPercentage,
      quantity: product.quantity,
    }),
  );

const currencyFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

export const formatCurrency = (value: number): string =>
  currencyFormatter.format(value);
