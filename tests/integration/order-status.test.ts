import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/app/_lib/session", () => ({ getSessionUserId: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { cancelOwnOrder, updateOrderStatus } from "@/app/_actions/order-status";
import { getOwnerDashboard } from "@/app/_data/dashboard";
import {
  createFixtures,
  createOrderFor,
  db,
  Fixtures,
  resetDatabase,
} from "../helpers/db";
import { loginAs } from "../helpers/mocks";

let f: Fixtures;
let orderId: string;

const statusOf = async (id: string) =>
  (await db.order.findUniqueOrThrow({ where: { id } })).status;

beforeEach(async () => {
  await resetDatabase();
  f = await createFixtures();
  // Bob é dono do restaurante A; Alice é cliente.
  await db.restaurant.update({
    where: { id: f.restaurantA.id },
    data: { ownerId: f.bob.id },
  });
  const order = await createOrderFor({
    userId: f.alice.id,
    restaurantId: f.restaurantA.id,
    productId: f.burger.id,
  });
  orderId = order.id;
  loginAs(f.bob.id);
});

describe("updateOrderStatus", () => {
  it("dono avança o pedido pelo fluxo completo", async () => {
    for (const status of ["PREPARING", "DELIVERING", "COMPLETED"] as const) {
      const result = await updateOrderStatus({ orderId, status });
      expect(result).toEqual({ success: true, data: { status } });
      expect(await statusOf(orderId)).toBe(status);
    }
  });

  it("atualiza statusUpdatedAt", async () => {
    const before = await db.order.findUniqueOrThrow({ where: { id: orderId } });
    await new Promise((resolve) => setTimeout(resolve, 5));
    await updateOrderStatus({ orderId, status: "PREPARING" });
    const after = await db.order.findUniqueOrThrow({ where: { id: orderId } });
    expect(after.statusUpdatedAt.getTime()).toBeGreaterThan(
      before.statusUpdatedAt.getTime(),
    );
  });

  it("recusa anônimo", async () => {
    loginAs(null);
    expect(await updateOrderStatus({ orderId, status: "PREPARING" })).toEqual({
      success: false,
      error: "UNAUTHENTICATED",
    });
    expect(await statusOf(orderId)).toBe("CONFIRMED");
  });

  it("o cliente do pedido não pode mudar o status como restaurante", async () => {
    loginAs(f.alice.id);
    expect(await updateOrderStatus({ orderId, status: "PREPARING" })).toEqual({
      success: false,
      error: "ORDER_NOT_FOUND",
    });
    expect(await statusOf(orderId)).toBe("CONFIRMED");
  });

  it("dono de outro restaurante não enxerga o pedido", async () => {
    const carol = await db.user.create({ data: { name: "Carol" } });
    await db.restaurant.update({
      where: { id: f.restaurantB.id },
      data: { ownerId: carol.id },
    });
    loginAs(carol.id);
    expect(await updateOrderStatus({ orderId, status: "PREPARING" })).toEqual({
      success: false,
      error: "ORDER_NOT_FOUND",
    });
    expect(await statusOf(orderId)).toBe("CONFIRMED");
  });

  it("recusa transição inválida (pular etapas ou voltar)", async () => {
    expect(await updateOrderStatus({ orderId, status: "COMPLETED" })).toEqual({
      success: false,
      error: "INVALID_STATUS_TRANSITION",
    });
    await db.order.update({
      where: { id: orderId },
      data: { status: "COMPLETED" },
    });
    expect(await updateOrderStatus({ orderId, status: "CANCELED" })).toEqual({
      success: false,
      error: "INVALID_STATUS_TRANSITION",
    });
    expect(await statusOf(orderId)).toBe("COMPLETED");
  });

  it("recusa entrada inválida e campos extras", async () => {
    expect(
      await updateOrderStatus({ orderId, status: "PREPARING", userId: "x" }),
    ).toEqual({ success: false, error: "INVALID_INPUT" });
    expect(await updateOrderStatus({ orderId, status: "ENTREGUE" })).toEqual({
      success: false,
      error: "INVALID_INPUT",
    });
  });

  it("concorrência: não grava se o status mudou depois da leitura", async () => {
    // Simula outra aba que concluiu o pedido entre a leitura e a gravação.
    const stale = await db.order.findUniqueOrThrow({
      where: { id: orderId },
      select: { status: true, restaurant: { select: { ownerId: true } } },
    });
    await db.order.update({
      where: { id: orderId },
      data: { status: "COMPLETED" },
    });
    const spy = vi
      .spyOn(db.order, "findUnique")
      .mockResolvedValueOnce(stale as never);

    const result = await updateOrderStatus({ orderId, status: "PREPARING" });

    spy.mockRestore();
    expect(result).toEqual({ success: false, error: "ORDER_STATUS_CHANGED" });
    expect(await statusOf(orderId)).toBe("COMPLETED");
  });

  it("concorrência: cliques duplicados geram uma única mudança", async () => {
    const results = await Promise.all([
      updateOrderStatus({ orderId, status: "PREPARING" }),
      updateOrderStatus({ orderId, status: "PREPARING" }),
    ]);
    expect(results.filter((r) => r.success)).toHaveLength(1);
    expect(await statusOf(orderId)).toBe("PREPARING");
  });
});

describe("cancelOwnOrder", () => {
  beforeEach(() => loginAs(f.alice.id));

  it("cliente cancela pedido confirmado", async () => {
    expect(await cancelOwnOrder(orderId)).toEqual({
      success: true,
      data: { status: "CANCELED" },
    });
    expect(await statusOf(orderId)).toBe("CANCELED");
  });

  it("não cancela depois que o restaurante começou a preparar", async () => {
    await db.order.update({
      where: { id: orderId },
      data: { status: "PREPARING" },
    });
    expect(await cancelOwnOrder(orderId)).toEqual({
      success: false,
      error: "INVALID_STATUS_TRANSITION",
    });
    expect(await statusOf(orderId)).toBe("PREPARING");
  });

  it("não cancela pedido de outra pessoa", async () => {
    loginAs(f.bob.id);
    expect(await cancelOwnOrder(orderId)).toEqual({
      success: false,
      error: "ORDER_NOT_FOUND",
    });
    expect(await statusOf(orderId)).toBe("CONFIRMED");
  });

  it("não cancela se o restaurante mudou o status depois da leitura", async () => {
    await db.order.update({
      where: { id: orderId },
      data: { status: "PREPARING" },
    });
    const spy = vi
      .spyOn(db.order, "findFirst")
      .mockResolvedValueOnce({ status: "CONFIRMED" } as never);

    const result = await cancelOwnOrder(orderId);

    spy.mockRestore();
    expect(result).toEqual({ success: false, error: "ORDER_STATUS_CHANGED" });
    expect(await statusOf(orderId)).toBe("PREPARING");
  });

  it("recusa anônimo e id inválido", async () => {
    expect(await cancelOwnOrder("nao-e-uuid")).toEqual({
      success: false,
      error: "INVALID_INPUT",
    });
    loginAs(null);
    expect(await cancelOwnOrder(orderId)).toEqual({
      success: false,
      error: "UNAUTHENTICATED",
    });
  });
});

describe("getOwnerDashboard", () => {
  it("mostra só pedidos dos restaurantes do dono, sem dados pessoais extras", async () => {
    await createOrderFor({
      userId: f.alice.id,
      restaurantId: f.restaurantB.id,
      productId: f.otherRestaurantProduct.id,
    });

    const dashboard = await getOwnerDashboard(f.bob.id);

    expect(dashboard.restaurants.map((r) => r.id)).toEqual([f.restaurantA.id]);
    expect(dashboard.active.map((o) => o.id)).toEqual([orderId]);
    expect(dashboard.finished).toEqual([]);
    expect(dashboard.active[0]?.customerName).toBe("Alice");
    expect(JSON.stringify(dashboard)).not.toContain("alice@example.com");
  });

  it("quem não é dono não vê nada", async () => {
    const dashboard = await getOwnerDashboard(f.alice.id);
    expect(dashboard.restaurants).toEqual([]);
    expect(dashboard.active).toEqual([]);
  });

  it("separa pedidos concluídos dos ativos", async () => {
    await db.order.update({
      where: { id: orderId },
      data: { status: "COMPLETED" },
    });
    const dashboard = await getOwnerDashboard(f.bob.id);
    expect(dashboard.active).toEqual([]);
    expect(dashboard.finished.map((o) => o.id)).toEqual([orderId]);
  });
});
