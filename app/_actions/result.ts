export type ActionError =
  | "UNAUTHENTICATED"
  | "RATE_LIMITED"
  | "INVALID_INPUT"
  | "RESTAURANT_NOT_FOUND"
  | "PRODUCT_NOT_FOUND"
  | "PRODUCT_FROM_OTHER_RESTAURANT";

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
};
