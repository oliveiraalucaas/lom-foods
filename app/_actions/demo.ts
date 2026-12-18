"use server";

import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import {
  sessionCookieName,
  shouldUseSecureCookies,
} from "../_lib/auth-cookies";
import {
  DEMO_ACCOUNTS,
  DEMO_SESSION_MAX_AGE_SECONDS,
  isDemoLoginEnabled,
} from "../_lib/demo";
import { db } from "../_lib/prisma";
import { consumeRateLimit, RATE_LIMITS } from "../_lib/rate-limit";
import { getClientIp } from "../_lib/request";
import { demoAccountSchema } from "../_lib/schemas";
import { ActionResult, fail, ok } from "./result";

/**
 * Entra numa conta de demonstração criando uma sessão no banco, no mesmo
 * formato das sessões do NextAuth (adapter Prisma). Só funciona com
 * DEMO_LOGIN_ENABLED=true e com as contas criadas pelo seed.
 */
export const signInAsDemo = async (
  account: unknown,
): Promise<ActionResult<{ redirectTo: string }>> => {
  if (!isDemoLoginEnabled()) return fail("DEMO_DISABLED");

  const parsed = demoAccountSchema.safeParse(account);
  if (!parsed.success) return fail("INVALID_INPUT");

  const ip = await getClientIp();
  if (!(await consumeRateLimit(`demo-login:${ip}`, RATE_LIMITS.demoLogin))) {
    return fail("RATE_LIMITED");
  }

  const demo = DEMO_ACCOUNTS[parsed.data];
  const user = await db.user.findUnique({
    where: { email: demo.email },
    select: { id: true },
  });
  if (!user) return fail("DEMO_DISABLED");

  const sessionToken = randomBytes(32).toString("hex");
  const expires = new Date(Date.now() + DEMO_SESSION_MAX_AGE_SECONDS * 1000);

  await db.session.create({
    data: { sessionToken, userId: user.id, expires },
  });

  const cookieStore = await cookies();
  cookieStore.set(sessionCookieName(), sessionToken, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: shouldUseSecureCookies(),
    expires,
  });

  return ok({ redirectTo: demo.redirectTo });
};
