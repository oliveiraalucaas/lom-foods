import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/app/_lib/session", () => ({ getSessionUserId: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { createReview } from "@/app/_actions/review";
import {
  getRecentReviews,
  getRestaurantRatings,
  publicReviewerName,
} from "@/app/_data/reviews";
import { MAX_REVIEW_COMMENT_LENGTH } from "@/app/_lib/schemas";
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

beforeEach(async () => {
  await resetDatabase();
  f = await createFixtures();
  const order = await createOrderFor({
    userId: f.alice.id,
    restaurantId: f.restaurantA.id,
    productId: f.burger.id,
    status: "COMPLETED",
  });
  orderId = order.id;
  loginAs(f.alice.id);
});

describe("createReview", () => {
  it("cliente avalia o próprio pedido concluído", async () => {
    const result = await createReview({
      orderId,
      rating: 5,
      comment: " Ótimo! ",
    });

    expect(result.success).toBe(true);
    const review = await db.review.findFirstOrThrow();
    expect(review).toMatchObject({
      orderId,
      userId: f.alice.id,
      restaurantId: f.restaurantA.id,
      rating: 5,
      comment: "Ótimo!",
    });
  });

  it("comentário vazio vira null", async () => {
    await createReview({ orderId, rating: 4, comment: "   " });
    expect((await db.review.findFirstOrThrow()).comment).toBeNull();
  });

  it("recusa anônimo", async () => {
    loginAs(null);
    expect(await createReview({ orderId, rating: 5 })).toEqual({
      success: false,
      error: "UNAUTHENTICATED",
    });
    expect(await db.review.count()).toBe(0);
  });

  it("não avalia pedido de outra pessoa", async () => {
    loginAs(f.bob.id);
    expect(await createReview({ orderId, rating: 1 })).toEqual({
      success: false,
      error: "ORDER_NOT_FOUND",
    });
    expect(await db.review.count()).toBe(0);
  });

  it.each(["CONFIRMED", "PREPARING", "DELIVERING", "CANCELED"] as const)(
    "não avalia pedido %s",
    async (status) => {
      await db.order.update({ where: { id: orderId }, data: { status } });
      expect(await createReview({ orderId, rating: 5 })).toEqual({
        success: false,
        error: "ORDER_NOT_COMPLETED",
      });
      expect(await db.review.count()).toBe(0);
    },
  );

  it("avalia uma vez só", async () => {
    expect((await createReview({ orderId, rating: 5 })).success).toBe(true);
    expect(await createReview({ orderId, rating: 1 })).toEqual({
      success: false,
      error: "ALREADY_REVIEWED",
    });
    expect(await db.review.count()).toBe(1);
  });

  it.each([0, 6, 4.5, "5", -1])("recusa nota %s", async (rating) => {
    expect(await createReview({ orderId, rating })).toEqual({
      success: false,
      error: "INVALID_INPUT",
    });
  });

  it("recusa comentário longo demais e campos extras", async () => {
    expect(
      await createReview({
        orderId,
        rating: 5,
        comment: "a".repeat(MAX_REVIEW_COMMENT_LENGTH + 1),
      }),
    ).toEqual({ success: false, error: "INVALID_INPUT" });
    expect(
      await createReview({
        orderId,
        rating: 5,
        restaurantId: f.restaurantB.id,
      }),
    ).toEqual({ success: false, error: "INVALID_INPUT" });
    expect(await db.review.count()).toBe(0);
  });

  it("aceita comentário no limite", async () => {
    const result = await createReview({
      orderId,
      rating: 3,
      comment: "a".repeat(MAX_REVIEW_COMMENT_LENGTH),
    });
    expect(result.success).toBe(true);
  });
});

describe("restrições do banco em avaliações", () => {
  const insert = (rating: number, comment: string | null = null) =>
    db.review.create({
      data: {
        orderId,
        userId: f.alice.id,
        restaurantId: f.restaurantA.id,
        rating,
        comment,
      },
    });

  it("CHECK de nota entre 1 e 5", async () => {
    await expect(insert(0)).rejects.toThrow();
    await expect(insert(6)).rejects.toThrow();
  });

  it("CHECK de tamanho do comentário", async () => {
    await expect(insert(5, "a".repeat(281))).rejects.toThrow();
  });

  it("uma avaliação por pedido (índice único)", async () => {
    await insert(5);
    await expect(insert(4)).rejects.toThrow();
  });
});

describe("notas dos restaurantes", () => {
  const addCompletedReview = async (userId: string, rating: number) => {
    const order = await createOrderFor({
      userId,
      restaurantId: f.restaurantA.id,
      productId: f.burger.id,
      status: "COMPLETED",
    });
    await db.review.create({
      data: {
        orderId: order.id,
        userId,
        restaurantId: f.restaurantA.id,
        rating,
      },
    });
  };

  it("média com uma casa e contagem; restaurante sem avaliação fica de fora", async () => {
    await addCompletedReview(f.alice.id, 5);
    await addCompletedReview(f.alice.id, 4);
    await addCompletedReview(f.bob.id, 4);

    const ratings = await getRestaurantRatings([
      f.restaurantA.id,
      f.restaurantB.id,
    ]);

    expect(ratings).toEqual({ [f.restaurantA.id]: { average: 4.3, count: 3 } });
  });

  it("lista vazia não consulta nada", async () => {
    expect(await getRestaurantRatings([])).toEqual({});
  });

  it("avaliações públicas mostram só o primeiro nome", async () => {
    await addCompletedReview(f.alice.id, 5);
    const [review] = await getRecentReviews(f.restaurantA.id);
    expect(review?.reviewerName).toBe("Alice");
    expect(JSON.stringify(review)).not.toContain("alice@example.com");
    expect(publicReviewerName(null)).toBe("Cliente");
    expect(publicReviewerName("  ")).toBe("Cliente");
  });
});
