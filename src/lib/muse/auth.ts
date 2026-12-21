import { createHash, timingSafeEqual } from "node:crypto";
import { prisma } from "../prisma";

/**
 * Meta's Muse assistant calls the API with `Authorization: Bearer <token>`.
 * One token (MUSE_API_TOKEN) acts for one account (MUSE_USER_EMAIL); both
 * live only in the server's environment. Without them the API is off.
 */

const MIN_TOKEN_LENGTH = 32;

const digest = (value: string) => createHash("sha256").update(value).digest();

export function isValidMuseToken(header: string | null, expected = process.env.MUSE_API_TOKEN): boolean {
  if (!expected || expected.length < MIN_TOKEN_LENGTH || !header) return false;
  const match = header.match(/^Bearer\s+(.+)$/i);
  if (!match) return false;
  // Hashing first makes the comparison constant-time whatever the lengths
  return timingSafeEqual(digest(match[1].trim()), digest(expected));
}

/** The account Muse writes to, or null if it is not configured or not found. */
export async function museUserId(): Promise<string | null> {
  const email = process.env.MUSE_USER_EMAIL?.trim().toLowerCase();
  if (!email) return null;
  const user = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  return user?.id ?? null;
}
