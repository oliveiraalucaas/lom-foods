import { describe, expect, it } from "vitest";
import {
  calculateOrderTotals,
  centsToDecimalString,
  toCents,
} from "@/app/_helpers/pricing";

describe("calculateOrderTotals", () => {
  it("calcula em centavos, arredondando o desconto por item", () => {
    const totals = calculateOrderTotals(
      [
        { price: "30.00", discountPercentage: 10, quantity: 2 },
        { price: "17.90", discountPercentage: 7, quantity: 3 },
      ],
      "5.00",
    );

    expect(totals).toEqual({
      subtotalCents: 11370,
      totalDiscountsCents: 976, // 600 + round(375.9)
      deliveryFeeCents: 500,
      totalCents: 10894,
    });
  });

  it("sacola vazia: tudo zero (sem NaN e sem cobrar entrega)", () => {
    expect(calculateOrderTotals([], "5.00")).toEqual({
      subtotalCents: 0,
      totalDiscountsCents: 0,
      deliveryFeeCents: 0,
      totalCents: 0,
    });
  });

  it("não sofre com ponto flutuante (0.1 + 0.2)", () => {
    const totals = calculateOrderTotals(
      [
        { price: 0.1, discountPercentage: 0, quantity: 1 },
        { price: 0.2, discountPercentage: 0, quantity: 1 },
      ],
      0,
    );
    expect(totals.totalCents).toBe(30);
  });
});

describe("conversões", () => {
  it("toCents aceita número, string e Decimal-like", () => {
    expect(toCents(17.9)).toBe(1790);
    expect(toCents("17.90")).toBe(1790);
    expect(toCents({ toString: () => "17.90" })).toBe(1790);
  });

  it("centsToDecimalString gera duas casas", () => {
    expect(centsToDecimalString(10894)).toBe("108.94");
    expect(centsToDecimalString(500)).toBe("5.00");
  });
});
