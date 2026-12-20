import { db } from "../_lib/prisma";

/**
 * Todos os dados pessoais do usuário, para exportação (LGPD, art. 18).
 * Não inclui segredos: tokens OAuth e tokens de sessão ficam de fora.
 */
export const exportAccountData = async (userId: string) => {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      emailVerified: true,
      image: true,
      accounts: { select: { provider: true } },
      favoriteRestaurants: {
        select: { createdAt: true, restaurant: { select: { name: true } } },
        orderBy: { createdAt: "asc" },
      },
      orders: {
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          createdAt: true,
          status: true,
          statusUpdatedAt: true,
          subtotalPrice: true,
          totalDiscounts: true,
          deliveryFee: true,
          totalPrice: true,
          restaurant: { select: { name: true } },
          products: {
            select: {
              quantity: true,
              unitPrice: true,
              discountPercentage: true,
              product: { select: { name: true } },
            },
          },
        },
      },
      reviews: {
        orderBy: { createdAt: "asc" },
        select: {
          orderId: true,
          rating: true,
          comment: true,
          createdAt: true,
          restaurant: { select: { name: true } },
        },
      },
      ownedRestaurants: { select: { name: true } },
    },
  });
  if (!user) return null;

  const money = (value: { toString(): string }) => value.toString();

  return {
    geradoEm: new Date().toISOString(),
    conta: {
      id: user.id,
      nome: user.name,
      email: user.email,
      emailVerificadoEm: user.emailVerified,
      foto: user.image,
      loginsVinculados: user.accounts.map((account) => account.provider),
    },
    pedidos: user.orders.map((order) => ({
      id: order.id,
      restaurante: order.restaurant.name,
      criadoEm: order.createdAt,
      status: order.status,
      statusAtualizadoEm: order.statusUpdatedAt,
      subtotal: money(order.subtotalPrice),
      descontos: money(order.totalDiscounts),
      entrega: money(order.deliveryFee),
      total: money(order.totalPrice),
      itens: order.products.map((item) => ({
        produto: item.product.name,
        quantidade: item.quantity,
        precoUnitario: money(item.unitPrice),
        descontoPercentual: item.discountPercentage,
      })),
    })),
    favoritos: user.favoriteRestaurants.map((favorite) => ({
      restaurante: favorite.restaurant.name,
      desde: favorite.createdAt,
    })),
    avaliacoes: user.reviews.map((review) => ({
      pedidoId: review.orderId,
      restaurante: review.restaurant.name,
      nota: review.rating,
      comentario: review.comment,
      criadaEm: review.createdAt,
    })),
    restaurantesQueAdministro: user.ownedRestaurants.map((r) => r.name),
  };
};

export const getAccountSummary = (userId: string) =>
  db.user.findUnique({
    where: { id: userId },
    select: {
      name: true,
      email: true,
      _count: {
        select: { orders: true, favoriteRestaurants: true, reviews: true },
      },
    },
  });
