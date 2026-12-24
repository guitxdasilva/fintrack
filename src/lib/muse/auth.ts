import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "../prisma";

/**
 * Meta's Muse assistant calls the API with `Authorization: Bearer <token>`.
 *
 * Tokens are created per person in Settings (MuseToken, stored as a SHA-256
 * hash): the person's label is recorded as the author of what they enter.
 * The older single token from the environment (MUSE_API_TOKEN acting for
 * MUSE_USER_EMAIL) still works, without an author.
 */

const MIN_TOKEN_LENGTH = 32;
const TOKEN_PREFIX = "fmt_";

const digest = (value: string) => createHash("sha256").update(value).digest();
export const hashMuseToken = (token: string) => digest(token).toString("hex");

/** A new token: shown to the user once, only its hash is kept. */
export function newMuseToken(): string {
  return TOKEN_PREFIX + randomBytes(32).toString("base64url");
}

function bearer(header: string | null): string | null {
  const match = header?.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : null;
}

export function isValidMuseToken(header: string | null, expected = process.env.MUSE_API_TOKEN): boolean {
  const token = bearer(header);
  if (!expected || expected.length < MIN_TOKEN_LENGTH || !token) return false;
  // Hashing first makes the comparison constant-time whatever the lengths
  return timingSafeEqual(digest(token), digest(expected));
}

export interface MuseCaller {
  userId: string;
  /** Person behind the token; null for the environment token. */
  author: string | null;
}

async function envCaller(): Promise<MuseCaller | null> {
  const email = process.env.MUSE_USER_EMAIL?.trim().toLowerCase();
  if (!email) return null;
  const user = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  return user ? { userId: user.id, author: null } : null;
}

export async function museCaller(header: string | null): Promise<MuseCaller | null> {
  const token = bearer(header);
  if (!token || token.length < MIN_TOKEN_LENGTH) return null;

  const stored = await prisma.museToken.findUnique({
    where: { tokenHash: hashMuseToken(token) },
    select: { id: true, userId: true, label: true },
  });
  if (stored) {
    prisma.museToken
      .update({ where: { id: stored.id }, data: { lastUsedAt: new Date() } })
      .catch(() => {});
    return { userId: stored.userId, author: stored.label };
  }

  return isValidMuseToken(header) ? envCaller() : null;
}

/** Runs `handler` for an authenticated Muse call, or answers 401. */
export async function withMuse(
  request: Request,
  handler: (caller: MuseCaller) => Promise<Response>
): Promise<Response> {
  const caller = await museCaller(request.headers.get("authorization"));
  if (!caller) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  try {
    return await handler(caller);
  } catch (error) {
    console.error("Muse API error:", (error as Error).message);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}
