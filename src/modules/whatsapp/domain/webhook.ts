import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Meta signs every webhook POST with the app secret:
 * `X-Hub-Signature-256: sha256=<hex hmac of the raw body>`.
 */
export function isValidSignature(
  rawBody: string,
  header: string | null,
  appSecret: string
): boolean {
  if (!header?.startsWith("sha256=") || !appSecret) return false;
  const expected = createHmac("sha256", appSecret).update(rawBody, "utf8").digest();
  let received: Buffer;
  try {
    received = Buffer.from(header.slice("sha256=".length), "hex");
  } catch {
    return false;
  }
  return received.length === expected.length && timingSafeEqual(received, expected);
}

export interface IncomingText {
  /** Meta's message id ("wamid...") */
  id: string;
  /** Sender's wa_id (digits) */
  from: string;
  text: string;
}

interface WebhookPayload {
  entry?: {
    changes?: {
      field?: string;
      value?: {
        messages?: {
          id?: string;
          from?: string;
          type?: string;
          text?: { body?: string };
        }[];
      };
    }[];
  }[];
}

/** Text messages in a webhook payload. Status updates and media are ignored. */
export function extractTextMessages(payload: unknown): IncomingText[] {
  const out: IncomingText[] = [];
  for (const entry of (payload as WebhookPayload)?.entry ?? []) {
    for (const change of entry.changes ?? []) {
      if (change.field !== "messages") continue;
      for (const message of change.value?.messages ?? []) {
        if (message.type !== "text") continue;
        const text = message.text?.body?.trim();
        if (!message.id || !message.from || !text) continue;
        out.push({ id: message.id, from: message.from, text: text.slice(0, 500) });
      }
    }
  }
  return out;
}
