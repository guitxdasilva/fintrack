import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { parseDateOnly } from "@/lib/dates";
import { withMuse } from "@/modules/muse/server/auth";
import { defaultScope, museEditSchema } from "@/modules/muse/domain/edit";
import { findByName } from "@/modules/muse/domain/period";
import { museRowSelect, presentRow, type MuseRow } from "@/modules/muse/domain/present";
import { normalizePattern } from "@/modules/quick-entry/domain/rules";
import { SERIES_SCOPES, seriesWhere, type SeriesScope } from "@/modules/transactions/domain/series";
import { checkBudgetAlertsLater } from "@/modules/notifications/server/budget-alerts";

export const runtime = "nodejs";

type Params = { params: Promise<{ id: string }> };

/** The transaction with this id, or the first installment of the series with this id. */
async function findTarget(userId: string, id: string) {
  const select = { id: true, userId: true, type: true, isFixed: true, installmentGroupId: true, currentInstallment: true };
  return (
    (await prisma.transaction.findFirst({ where: { id, userId }, select })) ??
    (await prisma.transaction.findFirst({
      where: { installmentGroupId: id, userId },
      orderBy: { currentInstallment: "asc" },
      select,
    }))
  );
}

/**
 * Corrects a transaction (or its series): category, description, amount,
 * date, paid. `rule` also learns "keyword → category" for future entries.
 * The change counts as reviewed.
 */
export function PATCH(request: NextRequest, { params }: Params) {
  return withMuse(request, async ({ userId }) => {
    const { id } = await params;
    const target = await findTarget(userId, id);
    if (!target) return NextResponse.json({ error: "Lançamento não encontrado" }, { status: 404 });

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
    }
    const parsed = museEditSchema.safeParse(body);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      return NextResponse.json({ error: `${issue.path.join(".") || "body"}: ${issue.message}` }, { status: 400 });
    }
    const edit = parsed.data;
    const scope = edit.scope ?? defaultScope(target, edit);
    if (scope !== "this" && edit.date !== undefined) {
      return NextResponse.json({ error: "date só pode ser alterada em um lançamento por vez (scope=this)" }, { status: 400 });
    }

    let category: { id: string; name: string } | null = null;
    if (edit.category) {
      const categories = await prisma.category.findMany({
        where: { userId, type: target.type },
        select: { id: true, name: true },
      });
      category = findByName(categories, edit.category);
      if (!category) {
        return NextResponse.json(
          { error: `Categoria "${edit.category}" não encontrada. Categorias: ${categories.map((c) => c.name).join(", ")}` },
          { status: 400 }
        );
      }
    }
    if (edit.rule && !category) {
      return NextResponse.json({ error: "rule precisa de category" }, { status: 400 });
    }

    const where = seriesWhere({ ...target, userId }, scope);
    const data: Record<string, unknown> = { needsReview: false };
    if (category) data.categoryId = category.id;
    if (edit.amount !== undefined) data.amount = edit.amount;
    if (edit.date !== undefined) data.date = parseDateOnly(edit.date);
    if (edit.paid !== undefined) {
      data.paid = edit.paid;
      data.paidAt = edit.paid ? new Date() : null;
    }

    // Installments keep their "(n/total)" suffix when the description changes
    const rows = await prisma.transaction.findMany({
      where,
      select: { id: true, currentInstallment: true, installments: true, isFixed: true },
    });
    await prisma.$transaction(
      rows.map((row) =>
        prisma.transaction.update({
          where: { id: row.id },
          data: {
            ...data,
            ...(edit.description !== undefined && {
              description:
                row.installments && !row.isFixed && row.currentInstallment
                  ? `${edit.description} (${row.currentInstallment}/${row.installments})`
                  : edit.description,
            }),
          },
        })
      )
    );

    let rule: { pattern: string; category: string } | null = null;
    if (edit.rule && category) {
      const pattern = normalizePattern(edit.rule);
      if (pattern.length >= 2) {
        await prisma.categoryRule.upsert({
          where: { userId_pattern: { userId, pattern } },
          create: { userId, pattern, categoryId: category.id },
          update: { categoryId: category.id },
        });
        rule = { pattern, category: category.name };
      }
    }

    if (category || edit.amount !== undefined || edit.date !== undefined) checkBudgetAlertsLater(userId);

    const updated = (await prisma.transaction.findUnique({ where: { id: target.id }, select: museRowSelect })) as MuseRow;
    return NextResponse.json({ data: { updated: rows.length, scope, transaction: presentRow(updated), rule } });
  });
}

/**
 * Deletes a transaction. Default scope: the whole purchase for an
 * installment purchase, only this one otherwise (`?scope=this|future|all`).
 */
export function DELETE(request: NextRequest, { params }: Params) {
  return withMuse(request, async ({ userId }) => {
    const { id } = await params;
    const target = await findTarget(userId, id);
    if (!target) return NextResponse.json({ error: "Lançamento não encontrado" }, { status: 404 });

    const requested = request.nextUrl.searchParams.get("scope");
    if (requested && !(SERIES_SCOPES as readonly string[]).includes(requested)) {
      return NextResponse.json({ error: "scope deve ser this, future ou all" }, { status: 400 });
    }
    const scope = (requested as SeriesScope | null) ?? defaultScope(target, {});

    const row = (await prisma.transaction.findUnique({ where: { id: target.id }, select: museRowSelect })) as MuseRow;
    const { count } = await prisma.transaction.deleteMany({ where: seriesWhere({ ...target, userId }, scope) });
    checkBudgetAlertsLater(userId);

    return NextResponse.json({ data: { deleted: count, scope, transaction: presentRow(row) } });
  });
}
