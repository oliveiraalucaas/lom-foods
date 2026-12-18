import { describe, expect, it } from "vitest";
import {
  calculateCartItemTotal,
  calculateProductTotalPrice,
  formatCurrency,
} from "@/app/_helpers/price";
import { calculateOrderTotals } from "@/app/_helpers/pricing";
import { getInitials } from "@/app/_helpers/user";

describe("getInitials", () => {
  it.each([
    ["Maria Silva", "MS"],
    ["Maria da Silva Souza", "MS"],
    ["Maria", "M"],
    ["  maria   silva  ", "MS"],
    ["", ""],
    [null, ""],
    [undefined, ""],
  ])("%j -> %j", (name, expected) => {
    expect(getInitials(name)).toBe(expected);
  });
});

describe("formatCurrency", () => {
  it("formata em reais", () => {
    // Intl usa espaço não separável entre R$ e o valor.
    expect(formatCurrency(1234.5).replace(/\s/g, " ")).toBe("R$ 1.234,50");
    expect(formatCurrency(0).replace(/\s/g, " ")).toBe("R$ 0,00");
  });
});

describe("preço por item x total do pedido", () => {
  it("soma dos itens com desconto + entrega = total do pedido", () => {
    const lines = [
      { price: "17.90", discountPercentage: 7, quantity: 3 },
      { price: "30.00", discountPercentage: 10, quantity: 2 },
      { price: "9.99", discountPercentage: 33, quantity: 7 },
    ];
    const itemsSum = lines.reduce(
      (acc, line) => acc + Math.round(calculateCartItemTotal(line) * 100),
      0,
    );
    const totals = calculateOrderTotals(lines, "5.00");
    expect(itemsSum + totals.deliveryFeeCents).toBe(totals.totalCents);
  });

  it("preço unitário com desconto", () => {
    expect(
      calculateProductTotalPrice({ price: "17.90", discountPercentage: 7 }),
    ).toBe(16.65); // 1790 - round(125.3) = 1665
  });
});
