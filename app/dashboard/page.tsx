import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import Header from "../_components/header";
import OrderStatusBadge from "../_components/order-status-badge";
import { Card, CardContent } from "../_components/ui/card";
import { DashboardOrder, getOwnerDashboard } from "../_data/dashboard";
import { formatCurrency } from "../_helpers/price";
import { getSessionUserId } from "../_lib/session";
import OrderStatusActions from "./_components/order-status-actions";

export const metadata: Metadata = { title: "Painel do restaurante" };

const timeFormatter = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short",
  timeStyle: "short",
  timeZone: "America/Sao_Paulo",
});

const DashboardOrderCard = ({ order }: { order: DashboardOrder }) => (
  <Card data-testid="dashboard-order" data-order-id={order.id}>
    <CardContent className="space-y-3 p-4">
      <div className="flex items-center justify-between gap-2">
        <OrderStatusBadge status={order.status} />
        <span className="text-xs text-muted-foreground">
          {timeFormatter.format(order.createdAt)}
        </span>
      </div>

      <div className="text-sm">
        <span className="font-semibold">{order.restaurant.name}</span>
        <span className="text-muted-foreground"> · {order.customerName}</span>
      </div>

      <ul className="space-y-1 text-xs text-muted-foreground">
        {order.products.map((item) => (
          <li key={item.id}>
            {item.quantity}x {item.product.name}
          </li>
        ))}
      </ul>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-semibold">
          {formatCurrency(Number(order.totalPrice))}
        </span>
        <OrderStatusActions orderId={order.id} status={order.status} />
      </div>
    </CardContent>
  </Card>
);

const DashboardPage = async () => {
  const userId = await getSessionUserId();
  if (!userId) redirect("/login?callbackUrl=/dashboard");

  const { restaurants, active, finished } = await getOwnerDashboard(userId);
  // Quem não é dono de restaurante não deve nem saber que o painel existe.
  if (restaurants.length === 0) notFound();

  return (
    <>
      <Header />
      <div className="space-y-8 px-5 py-6">
        <div>
          <h1 className="text-lg font-semibold">Painel do restaurante</h1>
          <p className="text-sm text-muted-foreground">
            {restaurants.map((r) => r.name).join(", ")}
          </p>
        </div>

        <section className="space-y-3">
          <h2 className="font-semibold">Em andamento ({active.length})</h2>
          {active.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Nenhum pedido em andamento.
            </p>
          ) : (
            active.map((order) => (
              <DashboardOrderCard key={order.id} order={order} />
            ))
          )}
        </section>

        <section className="space-y-3">
          <h2 className="font-semibold">Finalizados recentemente</h2>
          {finished.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Nenhum pedido finalizado ainda.
            </p>
          ) : (
            finished.map((order) => (
              <DashboardOrderCard key={order.id} order={order} />
            ))
          )}
        </section>
      </div>
    </>
  );
};

export default DashboardPage;
