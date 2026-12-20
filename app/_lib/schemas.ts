import { z } from "zod";

export const MAX_ITEM_QUANTITY = 99;
export const MAX_ORDER_ITEMS = 50;
export const MAX_SEARCH_LENGTH = 100;
export const MAX_SEARCH_RESULTS = 20;

export const idSchema = z.uuid();

export const createOrderSchema = z
  .object({
    restaurantId: idSchema,
    items: z
      .array(
        z
          .object({
            productId: idSchema,
            quantity: z.int().min(1).max(MAX_ITEM_QUANTITY),
          })
          .strict(),
      )
      .min(1)
      .max(MAX_ORDER_ITEMS)
      .refine(
        (items) =>
          new Set(items.map((item) => item.productId)).size === items.length,
        { message: "Produto repetido no pedido." },
      ),
  })
  // Rejeita campos extras (ex.: userId, totalPrice, status) vindos do cliente.
  .strict();

export type CreateOrderInput = z.infer<typeof createOrderSchema>;

export const searchSchema = z.string().trim().min(1).max(MAX_SEARCH_LENGTH);

export const MAX_REVIEW_COMMENT_LENGTH = 280;

export const updateOrderStatusSchema = z
  .object({
    orderId: idSchema,
    status: z.enum([
      "CONFIRMED",
      "PREPARING",
      "DELIVERING",
      "COMPLETED",
      "CANCELED",
    ]),
  })
  .strict();

export const createReviewSchema = z
  .object({
    orderId: idSchema,
    rating: z.int().min(1).max(5),
    comment: z
      .string()
      .trim()
      .max(MAX_REVIEW_COMMENT_LENGTH)
      .optional()
      .transform((value) => (value ? value : undefined)),
  })
  .strict();

/** Exclusão de conta exige digitar a palavra exata (evita clique acidental). */
export const DELETE_ACCOUNT_CONFIRMATION = "EXCLUIR";
export const deleteAccountSchema = z
  .object({ confirmation: z.literal(DELETE_ACCOUNT_CONFIRMATION) })
  .strict();

export const demoAccountSchema = z.enum(["customer", "owner"]);
