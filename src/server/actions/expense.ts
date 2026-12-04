"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { db } from "@/lib/db";
import { isCompanyReceiptKey } from "@/lib/files";
import { fromDateInputValue, todayInBelgrade, addDays } from "@/lib/format";
import { requireCompanyMember } from "@/lib/permissions";
import { type ExpenseInput, expenseSchema } from "@/lib/validation/expense";

import { type ActionResult, GENERIC_ERROR, invalid } from "./types";

/** Trošak pripada firmi: vozilo i član (plata) moraju biti iz iste firme. */
async function checkRefs(
  companyId: string,
  d: { vehicleId: string | null; memberId: string | null },
) {
  if (d.vehicleId) {
    const v = await db.vehicle.findFirst({
      where: { id: d.vehicleId, companyId },
      select: { id: true },
    });
    if (!v) return false;
  }
  if (d.memberId) {
    const m = await db.companyMember.findFirst({
      where: { id: d.memberId, companyId },
      select: { id: true },
    });
    if (!m) return false;
  }
  return true;
}

function parse(companyId: string, input: ExpenseInput) {
  const parsed = expenseSchema.safeParse(input);
  if (!parsed.success) return { error: invalid(parsed.error) } as const;
  const d = parsed.data;
  if (d.date > addDays(todayInBelgrade(), 31) || d.date < "2020-01-01") {
    return {
      error: { ok: false, error: "Proverite datum.", fieldErrors: { date: "Proverite datum." } },
    } as const;
  }
  if (d.receiptKey && !isCompanyReceiptKey(d.receiptKey, companyId)) {
    return { error: { ok: false, error: GENERIC_ERROR } } as const;
  }
  return {
    data: {
      date: fromDateInputValue(d.date),
      category: d.category,
      amount: d.amount,
      vehicleId: d.vehicleId,
      memberId: d.category === "SALARY" ? d.memberId : null,
      note: d.note || null,
      receiptKey: d.receiptKey,
    },
  } as const;
}

/** Novi trošak (F9). Finansije vide vlasnik i dispečer, vozač ne. */
export async function createExpense(companyId: string, input: ExpenseInput): Promise<ActionResult> {
  await requireCompanyMember(companyId, { roles: ["OWNER", "DISPATCHER"] });
  const p = parse(companyId, input);
  if ("error" in p) return p.error as ActionResult;
  if (!(await checkRefs(companyId, p.data))) return { ok: false, error: GENERIC_ERROR };
  await db.expense.create({ data: { companyId, ...p.data } });
  revalidatePath("/panel/troskovi");
  revalidatePath("/panel");
  return { ok: true };
}

export async function updateExpense(
  companyId: string,
  expenseId: string,
  input: ExpenseInput,
): Promise<ActionResult> {
  await requireCompanyMember(companyId, { roles: ["OWNER", "DISPATCHER"] });
  const id = z.uuid().safeParse(expenseId);
  if (!id.success) return { ok: false, error: GENERIC_ERROR };
  const p = parse(companyId, input);
  if ("error" in p) return p.error as ActionResult;
  if (!(await checkRefs(companyId, p.data))) return { ok: false, error: GENERIC_ERROR };
  const res = await db.expense.updateMany({ where: { id: id.data, companyId }, data: p.data });
  if (res.count === 0) return { ok: false, error: GENERIC_ERROR };
  revalidatePath("/panel/troskovi");
  revalidatePath("/panel");
  return { ok: true };
}

export async function deleteExpense(companyId: string, expenseId: string): Promise<ActionResult> {
  await requireCompanyMember(companyId, { roles: ["OWNER", "DISPATCHER"] });
  const id = z.uuid().safeParse(expenseId);
  if (!id.success) return { ok: false, error: GENERIC_ERROR };
  await db.expense.deleteMany({ where: { id: id.data, companyId } });
  revalidatePath("/panel/troskovi");
  revalidatePath("/panel");
  return { ok: true };
}
