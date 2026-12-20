import type { OrderStatus } from "@/prisma/generated/browser";
import { db } from "@/app/_lib/prisma";

export { db };

/** Apaga todos os dados (mantém o schema). */
export const resetDatabase = async () => {
  const tables = await db.$queryRaw<{ tablename: string }[]>`
    SELECT tablename FROM pg_tables
    WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'
  `;
  if (tables.length === 0) return;

  const list = tables.map(({ tablename }) => `"${tablename}"`).join(", ");
  await db.$executeRawUnsafe(`TRUNCATE TABLE ${list} CASCADE`);
};

/**
 * Catálogo mínimo: dois restaurantes, produtos com e sem desconto, dois usuários.
 */
export const createFixtures = async () => {
  const category = await db.category.create({
    data: { name: "Hambúrgueres", imageUrl: "https://example.com/c.png" },
  });

  const restaurantA = await db.restaurant.create({
    data: {
      name: "Restaurante A",
      imageUrl: "https://example.com/a.png",
      deliveryFee: "5.00",
      deliveryTimeMinutes: 30,
    },
  });
  const restaurantB = await db.restaurant.create({
    data: {
      name: "Restaurante B",
      imageUrl: "https://example.com/b.png",
      deliveryFee: "0.00",
      deliveryTimeMinutes: 20,
    },
  });

  const product = (data: {
    name: string;
    price: string;
    discountPercentage: number;
    restaurantId: string;
  }) =>
    db.product.create({
      data: {
        ...data,
        description: "Produto de teste",
        imageUrl: "https://example.com/p.png",
        categoryId: category.id,
      },
    });

  const burger = await product({
    name: "Burger",
    price: "30.00",
    discountPercentage: 10,
    restaurantId: restaurantA.id,
  });
  const fries = await product({
    name: "Batata",
    price: "17.90",
    discountPercentage: 7,
    restaurantId: restaurantA.id,
  });
  const otherRestaurantProduct = await product({
    name: "Pizza",
    price: "20.00",
    discountPercentage: 0,
    restaurantId: restaurantB.id,
  });

  const alice = await db.user.create({
    data: { name: "Alice Teste", email: "alice@example.com" },
  });
  const bob = await db.user.create({
    data: { name: "Bob Teste", email: "bob@example.com" },
  });

  return {
    category,
    restaurantA,
    restaurantB,
    burger,
    fries,
    otherRestaurantProduct,
    alice,
    bob,
  };
};

export type Fixtures = Awaited<ReturnType<typeof createFixtures>>;

/** Pedido mínimo direto no banco, para testar regras sobre pedidos existentes. */
export const createOrderFor = (data: {
  userId: string;
  restaurantId: string;
  productId: string;
  status?: OrderStatus;
}) =>
  db.order.create({
    data: {
      userId: data.userId,
      restaurantId: data.restaurantId,
      status: data.status ?? "CONFIRMED",
      deliveryFee: "5.00",
      deliveryTimeMinutes: 30,
      subtotalPrice: "30.00",
      totalDiscounts: "3.00",
      totalPrice: "32.00",
      products: {
        create: {
          productId: data.productId,
          quantity: 1,
          unitPrice: "30.00",
          discountPercentage: 10,
        },
      },
    },
  });
