import { db } from "../_lib/prisma";
import { getSessionUserId } from "../_lib/session";
import { redirect } from "next/navigation";
import Header from "../_components/header";
import OrderItem from "./_components/order-item";

const MyOrdersPage = async () => {
  const userId = await getSessionUserId();

  if (!userId) {
    return redirect("/");
  }

  const orders = await db.order.findMany({
    where: {
      userId,
    },
    orderBy: {
      createdAt: "desc",
    },
    include: {
      restaurant: true,
      products: {
        include: {
          product: true,
        },
      },
      review: { select: { rating: true } },
    },
  });

  return (
    <>
      <Header />

      <div className="px-5 py-6">
        <h2 className="pb-6 text-lg font-semibold">Meus Pedidos</h2>

        {orders.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Você ainda não fez nenhum pedido.
          </p>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <OrderItem key={order.id} order={order} />
            ))}
          </div>
        )}
      </div>
    </>
  );
};

export default MyOrdersPage;
