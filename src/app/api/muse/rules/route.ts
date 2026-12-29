import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { withMuse } from "@/modules/muse/server/auth";
import { findByName } from "@/modules/muse/domain/period";
import { normalizePattern } from "@/modules/quick-entry/domain/rules";

export const runtime = "nodejs";

/**
 * Learned "keyword → category" rules ("bourbon" → Mercado), shared by every
 * person and channel of the account: new entries whose description contains
 * the keyword go to that category.
 */
export function GET(request: NextRequest) {
  return withMuse(request, async ({ userId }) => {
    const rules = await prisma.categoryRule.findMany({
      where: { userId },
      select: { pattern: true, category: { select: { name: true } } },
      orderBy: { pattern: "asc" },
    });
    return NextResponse.json({ data: rules.map((r) => ({ pattern: r.pattern, category: r.category.name })) });
  });
}

const ruleSchema = z.object({
  pattern: z.string().trim().min(2, "pattern muito curto").max(60),
  category: z.string().trim().min(1).max(100),
});

/** Creates or replaces a rule: { pattern, category }. */
export function POST(request: NextRequest) {
  return withMuse(request, async ({ userId }) => {
    const parsed = ruleSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      return NextResponse.json({ error: `${issue.path.join(".") || "body"}: ${issue.message}` }, { status: 400 });
    }
    const pattern = normalizePattern(parsed.data.pattern);
    if (pattern.length < 2) return NextResponse.json({ error: "pattern muito curto" }, { status: 400 });

    const categories = await prisma.category.findMany({ where: { userId }, select: { id: true, name: true } });
    const category = findByName(categories, parsed.data.category);
    if (!category) {
      return NextResponse.json(
        { error: `Categoria "${parsed.data.category}" não encontrada. Categorias: ${categories.map((c) => c.name).join(", ")}` },
        { status: 400 }
      );
    }

    await prisma.categoryRule.upsert({
      where: { userId_pattern: { userId, pattern } },
      create: { userId, pattern, categoryId: category.id },
      update: { categoryId: category.id },
    });
    return NextResponse.json({ data: { pattern, category: category.name } }, { status: 201 });
  });
}

/** Removes a rule: ?pattern=bourbon */
export function DELETE(request: NextRequest) {
  return withMuse(request, async ({ userId }) => {
    const pattern = normalizePattern(request.nextUrl.searchParams.get("pattern") ?? "");
    if (!pattern) return NextResponse.json({ error: "Informe pattern" }, { status: 400 });
    const { count } = await prisma.categoryRule.deleteMany({ where: { userId, pattern } });
    if (count === 0) return NextResponse.json({ error: "Regra não encontrada" }, { status: 404 });
    return NextResponse.json({ data: { deleted: pattern } });
  });
}
