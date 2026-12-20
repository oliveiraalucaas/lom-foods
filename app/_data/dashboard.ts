import { OrderStatus } from "@/prisma/generated/browser";
import { db } from "../_lib/prisma";
import { publicReviewerName } from "./reviews";

const ACTIVE_STATUSES: OrderStatus[] = ["CONFIRMED", "PREPARING", "DELIVERING"];

/**
 * Pedidos dos restaurantes do usuário: todos os ativos e os 20 últimos
 * finalizados. Do cliente, só o primeiro nome (mínimo necessário).
 */
export const getOwnerDashboard = async (userId: string) => {
  const restaurants = await db.restaurant.findMany({
    where: { ownerId: userId },
    orderBy: { name: "asc" },
    select: { id: true, name: true, imageUrl: true },
  });
  if (restaurants.length === 0)
    return { restaurants, active: [], finished: [] };

  const restaurantIds = restaurants.map((r) => r.id);
  const select = {
    id: true,
    status: true,
    createdAt: true,
    statusUpdatedAt: true,
    totalPrice: true,
    restaurant: { select: { id: true, name: true } },
    user: { select: { name: true } },
    products: {
      select: { id: true, quantity: true, product: { select: { name: true } } },
    },
  } as const;

  const [active, finished] = await Promise.all([
    db.order.findMany({
      where: {
        restaurantId: { in: restaurantIds },
        status: { in: ACTIVE_STATUSES },
      },
      orderBy: { createdAt: "asc" },
      select,
    }),
    db.order.findMany({
      where: {
        restaurantId: { in: restaurantIds },
        status: { notIn: ACTIVE_STATUSES },
      },
      orderBy: { statusUpdatedAt: "desc" },
      take: 20,
      select,
    }),
  ]);

  const toView = ({ user, ...order }: (typeof active)[number]) => ({
    ...order,
    customerName: publicReviewerName(user.name),
  });

  return {
    restaurants,
    active: active.map(toView),
    finished: finished.map(toView),
  };
};

export type DashboardOrder = Awaited<
  ReturnType<typeof getOwnerDashboard>
>["active"][number];
