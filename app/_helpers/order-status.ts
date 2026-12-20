import { OrderStatus } from "@/prisma/generated/browser";

/**
 * Fluxo do pedido:
 *
 *   CONFIRMED -> PREPARING -> DELIVERING -> COMPLETED
 *       \            \
 *        +-----------+----> CANCELED
 *
 * COMPLETED e CANCELED são finais.
 */
export const ORDER_STATUS_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  CONFIRMED: ["PREPARING", "CANCELED"],
  PREPARING: ["DELIVERING", "CANCELED"],
  DELIVERING: ["COMPLETED"],
  COMPLETED: [],
  CANCELED: [],
};

export const canTransitionOrderStatus = (
  from: OrderStatus,
  to: OrderStatus,
): boolean => ORDER_STATUS_TRANSITIONS[from].includes(to);

/** O cliente só pode cancelar enquanto o restaurante não começou a preparar. */
export const canCustomerCancel = (status: OrderStatus): boolean =>
  status === "CONFIRMED";

/** Só pedidos concluídos podem ser avaliados. */
export const canReviewOrder = (status: OrderStatus): boolean =>
  status === "COMPLETED";

export const isActiveOrderStatus = (status: OrderStatus): boolean =>
  ORDER_STATUS_TRANSITIONS[status].length > 0;

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  CONFIRMED: "Confirmado",
  PREPARING: "Preparando",
  DELIVERING: "Em transporte",
  COMPLETED: "Finalizado",
  CANCELED: "Cancelado",
};

/** Texto do botão que leva o pedido para cada status (painel do restaurante). */
export const ORDER_STATUS_ACTION_LABELS: Record<OrderStatus, string> = {
  CONFIRMED: "Confirmar",
  PREPARING: "Começar preparo",
  DELIVERING: "Saiu para entrega",
  COMPLETED: "Marcar como entregue",
  CANCELED: "Cancelar pedido",
};
