import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/resend";
import { VerifyEmail } from "@/lib/emails/verify-email";
import { hashToken } from "@/lib/tokens";

const TTL_MS = 24 * 60 * 60 * 1000;

/** Replaces any pending link with a new one and emails it. */
export async function sendVerificationEmail(user: { id: string; name: string; email: string }) {
  const token = crypto.randomBytes(32).toString("hex");
  await prisma.$transaction([
    prisma.emailVerificationToken.deleteMany({ where: { userId: user.id } }),
    prisma.emailVerificationToken.create({
      data: { token: hashToken(token), userId: user.id, expiresAt: new Date(Date.now() + TTL_MS) },
    }),
  ]);

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || process.env.NEXTAUTH_URL || "http://localhost:3000";
  await sendEmail({
    to: user.email,
    subject: "Confirme seu email - Finplanix",
    html: VerifyEmail({
      userName: user.name,
      verifyUrl: `${baseUrl}/api/auth/verify-email?token=${token}`,
    }),
  });
}

export type VerifyResult = "ok" | "invalid" | "expired";

/** Marks the link's user as verified; a link works once. */
export async function verifyEmailToken(token: string): Promise<VerifyResult> {
  const row = await prisma.emailVerificationToken.findUnique({ where: { token: hashToken(token) } });
  if (!row) return "invalid";
  if (row.expiresAt < new Date()) {
    await prisma.emailVerificationToken.delete({ where: { id: row.id } });
    return "expired";
  }
  await prisma.$transaction([
    prisma.user.update({ where: { id: row.userId }, data: { emailVerified: new Date() } }),
    prisma.emailVerificationToken.deleteMany({ where: { userId: row.userId } }),
  ]);
  return "ok";
}
