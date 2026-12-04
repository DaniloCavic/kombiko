import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ExpenseForm } from "@/components/expenses/expense-form";
import { db } from "@/lib/db";
import { toDateInputValue } from "@/lib/format";
import { requireActiveCompany } from "@/lib/permissions";
import { expenseOptions } from "@/server/queries/expenses";

export const metadata: Metadata = { title: "Izmena troška" };

export default async function EditExpensePage({ params }: PageProps<"/panel/troskovi/[id]">) {
  const { company } = await requireActiveCompany("/panel/troskovi");
  const { id } = await params;
  const expense = await db.expense.findFirst({ where: { id, companyId: company.companyId } });
  if (!expense) notFound();
  const options = await expenseOptions(company.companyId);
  return (
    <div className="grid gap-6">
      <h1 className="text-2xl font-semibold">Izmena troška</h1>
      <div className="bg-card rounded-xl border p-4 sm:p-6">
        <ExpenseForm
          companyId={company.companyId}
          expenseId={expense.id}
          vehicles={options.vehicles}
          members={options.members}
          initial={{
            date: toDateInputValue(expense.date),
            category: expense.category,
            amount: expense.amount,
            vehicleId: expense.vehicleId,
            memberId: expense.memberId,
            note: expense.note ?? "",
            receiptKey: expense.receiptKey,
          }}
        />
      </div>
    </div>
  );
}
