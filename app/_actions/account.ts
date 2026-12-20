"use server";

import { cookies } from "next/headers";
import { sessionCookieName } from "../_lib/auth-cookies";
import { isDemoUserId } from "../_lib/demo";
import { db } from "../_lib/prisma";
import { consumeRateLimit, RATE_LIMITS } from "../_lib/rate-limit";
import { deleteAccountSchema } from "../_lib/schemas";
import { getSessionUserId } from "../_lib/session";
import { ActionResult, fail, ok } from "./result";

/**
 * Exclui a conta do usuário da sessão e todos os dados dele (pedidos,
 * avaliações, favoritos, sessões e logins vinculados, em cascata no banco).
 * Restaurantes que ele administrava ficam sem dono. Contas demo, que são
 * compartilhadas, não podem ser excluídas.
 */
export const deleteAccount = async (
  input: unknown,
): Promise<ActionResult<{ deleted: true }>> => {
  const userId = await getSessionUserId();
  if (!userId) return fail("UNAUTHENTICATED");

  const allowed = await consumeRateLimit(
    `account-delete:${userId}`,
    RATE_LIMITS.deleteAccount,
  );
  if (!allowed) return fail("RATE_LIMITED");

  const parsed = deleteAccountSchema.safeParse(input);
  if (!parsed.success) return fail("INVALID_INPUT");

  if (isDemoUserId(userId)) return fail("DEMO_ACCOUNT_PROTECTED");

  await db.user.delete({ where: { id: userId } });

  const cookieStore = await cookies();
  cookieStore.delete(sessionCookieName());

  return ok({ deleted: true });
};
