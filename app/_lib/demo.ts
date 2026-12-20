/**
 * Contas de demonstração (criadas pelo seed). Permitem que quem visita o
 * portfólio teste o app sem conta Google. São contas COMPARTILHADAS.
 */
export const DEMO_ACCOUNTS = {
  customer: {
    id: "demo-customer",
    email: "cliente.demo@lomfoods.example",
    name: "Cliente Demo",
    redirectTo: "/",
  },
  owner: {
    id: "demo-owner",
    email: "restaurante.demo@lomfoods.example",
    name: "Restaurante Demo",
    redirectTo: "/dashboard",
  },
} as const;

export const isDemoUserId = (userId: string) =>
  Object.values(DEMO_ACCOUNTS).some((account) => account.id === userId);

export type DemoAccount = keyof typeof DEMO_ACCOUNTS;

export const DEMO_SESSION_MAX_AGE_SECONDS = 60 * 60 * 24; // 1 dia

export const isDemoLoginEnabled = () =>
  process.env.DEMO_LOGIN_ENABLED === "true";
