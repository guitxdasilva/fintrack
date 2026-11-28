import webpush from "web-push";
import { prisma } from "../prisma";

export interface PushMessage {
  title: string;
  body: string;
  /** Page opened when the notification is tapped */
  url?: string;
  /** Notifications with the same tag replace each other */
  tag?: string;
}

let configured: boolean | null = null;

function configure(): boolean {
  if (configured !== null) return configured;
  const publicKey = process.env.VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT;
  configured = !!(publicKey && privateKey && subject);
  if (configured) webpush.setVapidDetails(subject!, publicKey!, privateKey!);
  return configured;
}

export function vapidPublicKey(): string | null {
  return process.env.VAPID_PUBLIC_KEY || null;
}

/**
 * Sends to every device of the user. Devices the push service no longer
 * knows (app uninstalled, permission revoked) are removed. Returns how many
 * devices accepted the message.
 */
export async function sendPush(userId: string, message: PushMessage): Promise<number> {
  if (!configure()) return 0;

  const devices = await prisma.pushDevice.findMany({ where: { userId } });
  const payload = JSON.stringify(message);

  const results = await Promise.all(
    devices.map(async (device) => {
      try {
        await webpush.sendNotification(
          { endpoint: device.endpoint, keys: { p256dh: device.p256dh, auth: device.auth } },
          payload,
          { TTL: 24 * 60 * 60, urgency: "normal" }
        );
        return true;
      } catch (error) {
        const status = (error as { statusCode?: number }).statusCode;
        if (status === 404 || status === 410) {
          await prisma.pushDevice.delete({ where: { id: device.id } }).catch(() => {});
        } else {
          console.warn("Push failed", status, (error as Error).message);
        }
        return false;
      }
    })
  );

  return results.filter(Boolean).length;
}
