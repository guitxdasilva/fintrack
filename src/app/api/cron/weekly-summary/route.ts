import { NextRequest, NextResponse } from "next/server";
import { sendWeeklySummaries } from "@/modules/notifications/server/weekly-summary";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Weekly budget summary push, called by Vercel Cron (see vercel.json).
 * Vercel sends `Authorization: Bearer <CRON_SECRET>`.
 */
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const notified = await sendWeeklySummaries();
  return NextResponse.json({ data: { notified } });
}
