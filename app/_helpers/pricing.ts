// Cálculo de valores do pedido em centavos inteiros, para evitar erros de
// ponto flutuante. Usado pelo servidor (fonte da verdade ao criar o pedido)
// e pelo cliente (exibição da sacola), então os dois sempre batem.

export type DecimalLike = number | string | { toString(): string };

export interface PricingLine {
  price: DecimalLike;
  discountPercentage: number;
  quantity: number;
}

export interface OrderTotals {
  subtotalCents: number;
  totalDiscountsCents: number;
  deliveryFeeCents: number;
  totalCents: number;
}

export const toCents = (value: DecimalLike): number =>
  Math.round(Number(value.toString()) * 100);

export const centsToNumber = (cents: number): number => cents / 100;

export const centsToDecimalString = (cents: number): string =>
  (cents / 100).toFixed(2);

/** Total de uma linha (preço x quantidade - desconto), em centavos. */
export const calculateLineTotalCents = (line: PricingLine): number => {
  const grossCents = toCents(line.price) * line.quantity;
  return grossCents - Math.round((grossCents * line.discountPercentage) / 100);
};

export const calculateOrderTotals = (
  lines: PricingLine[],
  deliveryFee: DecimalLike,
): OrderTotals => {
  let subtotalCents = 0;
  let totalDiscountsCents = 0;

  for (const line of lines) {
    const lineGrossCents = toCents(line.price) * line.quantity;
    subtotalCents += lineGrossCents;
    totalDiscountsCents += Math.round(
      (lineGrossCents * line.discountPercentage) / 100,
    );
  }

  const deliveryFeeCents = lines.length > 0 ? toCents(deliveryFee) : 0;

  return {
    subtotalCents,
    totalDiscountsCents,
    deliveryFeeCents,
    totalCents: subtotalCents - totalDiscountsCents + deliveryFeeCents,
  };
};
