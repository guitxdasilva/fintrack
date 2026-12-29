import { NextRequest, NextResponse } from "next/server";
import { handleIncomingText } from "@/modules/whatsapp/server/handle";
import { extractTextMessages, isValidSignature } from "@/modules/whatsapp/domain/webhook";

export const runtime = "nodejs";

/**
 * Meta's one-time check when the webhook is configured: echo `hub.challenge`
 * if `hub.verify_token` matches WHATSAPP_VERIFY_TOKEN.
 */
export function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const expected = process.env.WHATSAPP_VERIFY_TOKEN;

  if (
    expected &&
    params.get("hub.mode") === "subscribe" &&
    params.get("hub.verify_token") === expected
  ) {
    return new NextResponse(params.get("hub.challenge") ?? "", {
      status: 200,
      headers: { "Content-Type": "text/plain" },
    });
  }
  return new NextResponse("Forbidden", { status: 403 });
}

/** Incoming messages and status updates. Only signed requests are processed. */
export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  const secret = process.env.WHATSAPP_APP_SECRET ?? "";

  if (!isValidSignature(rawBody, request.headers.get("x-hub-signature-256"), secret)) {
    return new NextResponse("Invalid signature", { status: 401 });
  }

  let payload: unknown;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return new NextResponse("Bad request", { status: 400 });
  }

  for (const message of extractTextMessages(payload)) {
    try {
      const outcome = await handleIncomingText(message);
      console.info("WhatsApp message", message.id, outcome);
    } catch (error) {
      // Answer 200 anyway: a 5xx makes Meta retry, and the message is recorded
      console.error("WhatsApp message failed", message.id, (error as Error).message);
    }
  }

  return NextResponse.json({ ok: true });
}
