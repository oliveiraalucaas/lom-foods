import { NextResponse } from "next/server";
import { exportAccountData } from "@/app/_data/account";
import { consumeRateLimit, RATE_LIMITS } from "@/app/_lib/rate-limit";
import { getSessionUserId } from "@/app/_lib/session";

export const dynamic = "force-dynamic";

/** Baixa os dados do usuário da sessão em JSON. */
export async function GET() {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
  }

  const allowed = await consumeRateLimit(
    `account-export:${userId}`,
    RATE_LIMITS.exportAccount,
  );
  if (!allowed) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  }

  const data = await exportAccountData(userId);
  if (!data) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  return new NextResponse(JSON.stringify(data, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": 'attachment; filename="lom-foods-meus-dados.json"',
      "Cache-Control": "no-store",
    },
  });
}
