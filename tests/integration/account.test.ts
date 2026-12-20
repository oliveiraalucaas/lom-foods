import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/app/_lib/session", () => ({ getSessionUserId: vi.fn() }));
const cookieDelete = vi.fn();
vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({ delete: cookieDelete })),
}));

import { deleteAccount } from "@/app/_actions/account";
import { GET as exportRoute } from "@/app/api/account/export/route";
import { exportAccountData } from "@/app/_data/account";
import { DEMO_ACCOUNTS } from "@/app/_lib/demo";
import {
  createFixtures,
  createOrderFor,
  db,
  Fixtures,
  resetDatabase,
} from "../helpers/db";
import { loginAs } from "../helpers/mocks";

let f: Fixtures;

beforeEach(async () => {
  await resetDatabase();
  cookieDelete.mockClear();
  f = await createFixtures();

  // Dados da Alice
  const order = await createOrderFor({
    userId: f.alice.id,
    restaurantId: f.restaurantA.id,
    productId: f.burger.id,
    status: "COMPLETED",
  });
  await db.review.create({
    data: {
      orderId: order.id,
      userId: f.alice.id,
      restaurantId: f.restaurantA.id,
      rating: 5,
      comment: "Ótimo",
    },
  });
  await db.userFavoriteRestaurant.create({
    data: { userId: f.alice.id, restaurantId: f.restaurantB.id },
  });
  await db.account.create({
    data: {
      userId: f.alice.id,
      type: "oauth",
      provider: "google",
      providerAccountId: "g-alice",
      access_token: "SEGREDO-ACCESS",
      refresh_token: "SEGREDO-REFRESH",
      id_token: "SEGREDO-ID",
    },
  });
  await db.session.create({
    data: {
      sessionToken: "SEGREDO-SESSAO",
      userId: f.alice.id,
      expires: new Date(Date.now() + 60_000),
    },
  });
  await db.restaurant.update({
    where: { id: f.restaurantA.id },
    data: { ownerId: f.alice.id },
  });

  // Dados do Bob (não podem vazar nem ser apagados)
  await createOrderFor({
    userId: f.bob.id,
    restaurantId: f.restaurantB.id,
    productId: f.otherRestaurantProduct.id,
  });

  loginAs(f.alice.id);
});

describe("exportAccountData", () => {
  it("traz conta, pedidos, favoritos, avaliações e restaurantes do usuário", async () => {
    const data = await exportAccountData(f.alice.id);

    expect(data?.conta).toMatchObject({
      id: f.alice.id,
      email: "alice@example.com",
      loginsVinculados: ["google"],
    });
    expect(data?.pedidos).toHaveLength(1);
    expect(data?.pedidos[0]?.itens[0]).toMatchObject({
      produto: "Burger",
      quantidade: 1,
      precoUnitario: "30",
    });
    expect(data?.favoritos.map((fav) => fav.restaurante)).toEqual([
      "Restaurante B",
    ]);
    expect(data?.avaliacoes[0]).toMatchObject({ nota: 5, comentario: "Ótimo" });
    expect(data?.restaurantesQueAdministro).toEqual(["Restaurante A"]);
  });

  it("não inclui segredos nem dados de outras pessoas", async () => {
    const json = JSON.stringify(await exportAccountData(f.alice.id));
    for (const secret of [
      "SEGREDO-ACCESS",
      "SEGREDO-REFRESH",
      "SEGREDO-ID",
      "SEGREDO-SESSAO",
    ]) {
      expect(json).not.toContain(secret);
    }
    expect(json).not.toContain("bob@example.com");
    expect(json).not.toContain(f.bob.id);
  });
});

describe("GET /api/account/export", () => {
  it("anônimo recebe 401", async () => {
    loginAs(null);
    expect((await exportRoute()).status).toBe(401);
  });

  it("baixa o JSON do próprio usuário como anexo, sem cache", async () => {
    const response = await exportRoute();
    expect(response.status).toBe(200);
    expect(response.headers.get("content-disposition")).toContain("attachment");
    expect(response.headers.get("cache-control")).toBe("no-store");
    const body = await response.json();
    expect(body.conta.id).toBe(f.alice.id);
  });

  it("limita exportações por usuário", async () => {
    for (let i = 0; i < 5; i++) expect((await exportRoute()).status).toBe(200);
    expect((await exportRoute()).status).toBe(429);
  });
});

describe("deleteAccount", () => {
  it("apaga a conta e todos os dados do usuário, e só dele", async () => {
    const result = await deleteAccount({ confirmation: "EXCLUIR" });

    expect(result).toEqual({ success: true, data: { deleted: true } });
    expect(await db.user.findUnique({ where: { id: f.alice.id } })).toBeNull();
    expect(await db.order.count({ where: { userId: f.alice.id } })).toBe(0);
    expect(await db.review.count()).toBe(0);
    expect(await db.userFavoriteRestaurant.count()).toBe(0);
    expect(await db.account.count()).toBe(0);
    expect(await db.session.count()).toBe(0);
    expect(cookieDelete).toHaveBeenCalledWith("next-auth.session-token");

    // O restaurante continua, só sem dono; os dados do Bob continuam.
    const restaurant = await db.restaurant.findUniqueOrThrow({
      where: { id: f.restaurantA.id },
    });
    expect(restaurant.ownerId).toBeNull();
    expect(
      await db.user.findUnique({ where: { id: f.bob.id } }),
    ).not.toBeNull();
    expect(await db.order.count({ where: { userId: f.bob.id } })).toBe(1);
  });

  it("exige a confirmação exata e recusa campos extras", async () => {
    for (const input of [
      {},
      { confirmation: "excluir" },
      { confirmation: "EXCLUIR " },
      { confirmation: "EXCLUIR", userId: f.bob.id },
    ]) {
      expect(await deleteAccount(input)).toEqual({
        success: false,
        error: "INVALID_INPUT",
      });
    }
    expect(await db.user.count()).toBe(2);
  });

  it("anônimo não exclui nada", async () => {
    loginAs(null);
    expect(await deleteAccount({ confirmation: "EXCLUIR" })).toEqual({
      success: false,
      error: "UNAUTHENTICATED",
    });
    expect(await db.user.count()).toBe(2);
  });

  it("contas demo (compartilhadas) não podem ser excluídas", async () => {
    const demo = await db.user.create({
      data: {
        id: DEMO_ACCOUNTS.customer.id,
        email: DEMO_ACCOUNTS.customer.email,
        name: DEMO_ACCOUNTS.customer.name,
      },
    });
    loginAs(demo.id);

    expect(await deleteAccount({ confirmation: "EXCLUIR" })).toEqual({
      success: false,
      error: "DEMO_ACCOUNT_PROTECTED",
    });
    expect(await db.user.findUnique({ where: { id: demo.id } })).not.toBeNull();
  });
});
