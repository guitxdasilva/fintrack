import { getCreditCardMonthOffset } from "@/modules/cards/domain/invoice";
import { scheduleDate, splitInstallments } from "./schedule";

export interface NewTransactionInput {
  amount: number;
  type: "INCOME" | "EXPENSE";
  description: string;
  /** Calendar date (see lib/dates.ts) */
  date: Date;
  categoryId: string;
  paymentType?: string | null;
  cardId?: string | null;
  cardType?: "CREDIT" | "DEBIT" | null;
  installments?: number | null;
  isFixed?: boolean;
  fixedMonths?: number | null;
}

export interface CardBilling {
  closingDayType: string | null;
  closingDayValue: number | null;
}

export type TransactionKind = "single" | "installments" | "fixed";

/**
 * Rows to insert for a new transaction: one row, one per installment
 * (credit purchases are billed on day 1 of the invoice month), or one per
 * month of a fixed series. `card` must already belong to the user.
 */
export function buildTransactionRows(
  userId: string,
  input: NewTransactionInput,
  card: CardBilling | null,
  newGroupId: () => string = () => globalThis.crypto.randomUUID()
) {
  const { amount, type, description, date, categoryId, installments, isFixed, fixedMonths } = input;
  const paymentType = input.paymentType || null;
  const cardId = input.cardId || null;
  const cardType = input.cardType || null;

  let creditMonthOffset = 0;
  if (cardType === "CREDIT" && card?.closingDayType && card?.closingDayValue) {
    creditMonthOffset = getCreditCardMonthOffset(date, card.closingDayType, card.closingDayValue);
  }
  const purchaseDate = creditMonthOffset > 0 ? date : null;

  if (type === "EXPENSE" && installments && installments >= 2) {
    const groupId = newGroupId();
    const rows = splitInstallments(amount, installments).map((installmentAmount, i) => ({
      amount: installmentAmount,
      type,
      description: `${description} (${i + 1}/${installments})`,
      date: scheduleDate(date, i, creditMonthOffset),
      purchaseDate,
      userId,
      categoryId,
      paymentType,
      cardId,
      cardType,
      installments,
      currentInstallment: i + 1,
      installmentGroupId: groupId,
      isFixed: isFixed || false,
    }));
    return { kind: "installments" as TransactionKind, rows };
  }

  if (isFixed && fixedMonths && fixedMonths >= 2) {
    const groupId = newGroupId();
    const rows = Array.from({ length: fixedMonths }, (_, i) => ({
      amount,
      type,
      description,
      date: scheduleDate(date, i),
      purchaseDate: null as Date | null,
      userId,
      categoryId,
      paymentType: null as string | null,
      cardId: null as string | null,
      cardType: null as string | null,
      installments: fixedMonths,
      currentInstallment: i + 1,
      installmentGroupId: groupId,
      isFixed: true,
    }));
    return { kind: "fixed" as TransactionKind, rows };
  }

  return {
    kind: "single" as TransactionKind,
    rows: [
      {
        amount,
        type,
        description,
        date: scheduleDate(date, 0, creditMonthOffset),
        purchaseDate,
        userId,
        categoryId,
        paymentType,
        cardId,
        cardType,
        installments: null as number | null,
        currentInstallment: null as number | null,
        installmentGroupId: null as string | null,
        isFixed: isFixed || false,
      },
    ],
  };
}
