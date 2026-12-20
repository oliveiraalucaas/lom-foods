import { describe, expect, it } from "vitest";
import { OrderStatus } from "@/prisma/generated/browser";
import {
  canCustomerCancel,
  canReviewOrder,
  canTransitionOrderStatus,
  isActiveOrderStatus,
} from "@/app/_helpers/order-status";

const ALL = Object.values(OrderStatus);

/** Única lista de transições permitidas: qualquer outra deve ser recusada. */
const ALLOWED = new Set([
  "CONFIRMED->PREPARING",
  "CONFIRMED->CANCELED",
  "PREPARING->DELIVERING",
  "PREPARING->CANCELED",
  "DELIVERING->COMPLETED",
]);

describe("canTransitionOrderStatus", () => {
  for (const from of ALL) {
    for (const to of ALL) {
      const key = `${from}->${to}`;
      const expected = ALLOWED.has(key);
      it(`${key} ${expected ? "permitido" : "recusado"}`, () => {
        expect(canTransitionOrderStatus(from, to)).toBe(expected);
      });
    }
  }
});

describe("regras do cliente", () => {
  it("cancela só pedido confirmado", () => {
    expect(ALL.filter(canCustomerCancel)).toEqual(["CONFIRMED"]);
  });

  it("avalia só pedido concluído", () => {
    expect(ALL.filter(canReviewOrder)).toEqual(["COMPLETED"]);
  });

  it("pedidos ativos são os ainda em andamento", () => {
    expect(ALL.filter(isActiveOrderStatus).sort()).toEqual(
      ["CONFIRMED", "DELIVERING", "PREPARING"].sort(),
    );
  });
});
