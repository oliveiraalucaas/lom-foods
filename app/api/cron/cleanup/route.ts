import { NextResponse, type NextRequest } from "next/server";
import { cleanupExpiredData } from "@/app/_lib/cleanup";
import { isAuthorizedCronRequest } from "@/app/_lib/cron-auth";

export const dynamic = "force-dynamic";

/** Limpeza diária (cron da Vercel, ver vercel.json). */
export async function GET(request: NextRequest) {
  if (
    !isAuthorizedCronRequest(
      request.headers.get("authorization"),
      process.env.CRON_SECRET,
    )
  ) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const result = await cleanupExpiredData();
  console.log("cleanup", JSON.stringify(result));
  return NextResponse.json({ ok: true, ...result });
}
