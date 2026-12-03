/**
 * Outgoing calls to the WhatsApp Cloud API. All of them are best-effort:
 * Meta may refuse to message some countries (error 130497) and a failed reply
 * must never undo a saved transaction, so errors are logged and swallowed.
 */

const GRAPH_URL = "https://graph.facebook.com/v21.0";

async function post(body: Record<string, unknown>): Promise<boolean> {
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const token = process.env.WHATSAPP_TOKEN;
  if (!phoneNumberId || !token) return false;

  try {
    const res = await fetch(`${GRAPH_URL}/${phoneNumberId}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ messaging_product: "whatsapp", ...body }),
    });
    if (!res.ok) {
      const json = await res.json().catch(() => null);
      console.warn("WhatsApp API error:", res.status, json?.error?.code, json?.error?.message);
    }
    return res.ok;
  } catch (error) {
    console.warn("WhatsApp API unreachable:", (error as Error).message);
    return false;
  }
}

/**
 * Replies are off unless WHATSAPP_REPLIES=true. The test number (US) cannot
 * message Brazil (error 130497), and repeated failed sends count against the
 * app's standing with Meta; the push notification already confirms entries.
 */
export function repliesEnabled(): boolean {
  return process.env.WHATSAPP_REPLIES === "true";
}

/** Free-form reply; only allowed within 24h of the user's last message. */
export async function sendText(to: string, text: string): Promise<boolean> {
  if (!repliesEnabled()) return false;
  return post({ recipient_type: "individual", to, type: "text", text: { body: text } });
}

/** Blue ticks on the user's message. */
export function markAsRead(messageId: string): Promise<boolean> {
  return post({ status: "read", message_id: messageId });
}
