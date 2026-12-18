import { getServerSession } from "next-auth";
import { authOptions } from "./auth";

/**
 * Id do usuário autenticado, lido da sessão no servidor.
 * Nunca confie em um userId vindo do cliente: use sempre esta função.
 */
export const getSessionUserId = async (): Promise<string | null> => {
  const session = await getServerSession(authOptions);
  return session?.user?.id ?? null;
};
