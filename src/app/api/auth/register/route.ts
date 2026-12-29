import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { DEFAULT_CATEGORIES } from "@/modules/categories/domain/default-categories";
import { sendVerificationEmail } from "@/modules/auth/server/email-verification";
import { getClientIp, rateLimit } from "@/lib/rate-limit";
import bcrypt from "bcryptjs";
import { z } from "zod";

const registerSchema = z.object({
  name: z.string().min(2, "Nome deve ter pelo menos 2 caracteres"),
  email: z.string().email("Email inválido"),
  password: z.string().min(8, "Senha deve ter pelo menos 8 caracteres"),
});

export async function POST(request: Request) {
  try {
    const { success, retryAfter } = rateLimit(
      `register:${getClientIp(request.headers)}`,
      5,
      60 * 60 * 1000
    );
    if (!success) {
      return NextResponse.json(
        { error: "Muitas tentativas. Tente novamente mais tarde." },
        { status: 429, headers: { "Retry-After": String(retryAfter) } }
      );
    }

    const body = await request.json();
    const { name, email, password } = registerSchema.parse(body);

    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser && !existingUser.emailVerified) {
      // Never confirmed: send the link again instead of changing the account
      await sendVerificationEmail(existingUser).catch((e) => console.error("Error sending verification:", e));
      return NextResponse.json(
        { message: "Este email já foi cadastrado e aguarda confirmação. Reenviamos o link.", needsVerification: true },
        { status: 200 }
      );
    }

    if (existingUser) {
      return NextResponse.json(
        { error: "Este email já está em uso" },
        { status: 400 }
      );
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
      },
    });

    await prisma.category.createMany({
      data: DEFAULT_CATEGORIES.map((cat) => ({
        ...cat,
        userId: user.id,
      })),
    });

    try {
      await sendVerificationEmail(user);
    } catch (e) {
      // The account exists; the login screen can resend the link
      console.error("Error sending verification:", e);
    }

    return NextResponse.json(
      { message: "Conta criada. Confirme seu email para entrar.", needsVerification: true },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: error.issues[0].message },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: "Erro interno do servidor" },
      { status: 500 }
    );
  }
}
