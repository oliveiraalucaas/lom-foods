export type ActionError =
  | "UNAUTHENTICATED"
  | "RATE_LIMITED"
  | "INVALID_INPUT"
  | "RESTAURANT_NOT_FOUND"
  | "PRODUCT_NOT_FOUND"
  | "PRODUCT_FROM_OTHER_RESTAURANT"
  | "ORDER_NOT_FOUND"
  | "INVALID_STATUS_TRANSITION"
  | "ORDER_STATUS_CHANGED"
  | "ORDER_NOT_COMPLETED"
  | "ALREADY_REVIEWED"
  | "DEMO_DISABLED"
  | "DEMO_ACCOUNT_PROTECTED";

export type ActionResult<T> =
  { success: true; data: T } | { success: false; error: ActionError };

export const ok = <T>(data: T): ActionResult<T> => ({ success: true, data });

export const fail = <T = never>(error: ActionError): ActionResult<T> => ({
  success: false,
  error,
});

export const actionErrorMessages: Record<ActionError, string> = {
  UNAUTHENTICATED: "Faça login para continuar.",
  RATE_LIMITED: "Muitas tentativas em pouco tempo. Aguarde um minuto.",
  INVALID_INPUT: "Dados inválidos. Revise sua sacola e tente novamente.",
  RESTAURANT_NOT_FOUND: "Restaurante não encontrado.",
  PRODUCT_NOT_FOUND: "Um dos produtos não está mais disponível.",
  PRODUCT_FROM_OTHER_RESTAURANT:
    "Todos os produtos precisam ser do mesmo restaurante.",
  ORDER_NOT_FOUND: "Pedido não encontrado.",
  INVALID_STATUS_TRANSITION: "Esse pedido não pode ir para esse status.",
  ORDER_STATUS_CHANGED:
    "O pedido mudou enquanto você agia. Atualize a página e tente de novo.",
  ORDER_NOT_COMPLETED: "Só é possível avaliar pedidos entregues.",
  ALREADY_REVIEWED: "Você já avaliou esse pedido.",
  DEMO_DISABLED: "O login de demonstração está desativado.",
  DEMO_ACCOUNT_PROTECTED:
    "Contas de demonstração são compartilhadas e não podem ser excluídas.",
};
