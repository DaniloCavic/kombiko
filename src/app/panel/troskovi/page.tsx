import { ChevronLeft, ChevronRight, Receipt, Wallet } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { ExpenseForm } from "@/components/expenses/expense-form";
import { NativeSelect } from "@/components/forms/controls";
import { Button } from "@/components/ui/button";
import { db } from "@/lib/db";
import {
  expenseCategoryLabel,
  monthLabel,
  monthRange,
  parseMonth,
  shiftMonth,
  totalsByCategory,
} from "@/lib/expenses";
import { receiptUrl } from "@/lib/files";
import { formatDateOnly, formatRsd, fromDateInputValue, todayInBelgrade } from "@/lib/format";
import { requireActiveCompany } from "@/lib/permissions";
import { expenseOptions } from "@/server/queries/expenses";

export const metadata: Metadata = { title: "Troškovi" };

/** F9: troškovi po mesecu i kombiju, sa zbirom i platama (plus ili minus firme na tabli). */
export default async function ExpensesPage({ searchParams }: PageProps<"/panel/troskovi">) {
  const { company } = await requireActiveCompany("/panel/troskovi");
  const sp = await searchParams;
  const today = todayInBelgrade();
  const month = parseMonth(typeof sp.mesec === "string" ? sp.mesec : null) ?? today.slice(0, 7);
  const vehicleParam = typeof sp.vozilo === "string" ? sp.vozilo : "";
  const range = monthRange(month);

  const options = await expenseOptions(company.companyId);
  const vehicleId = options.vehicles.some((v) => v.id === vehicleParam) ? vehicleParam : "";

  const where = {
    companyId: company.companyId,
    date: { gte: fromDateInputValue(range.from), lte: fromDateInputValue(range.to) },
    ...(vehicleId ? { vehicleId } : {}),
  };
  const [rows, income] = await Promise.all([
    db.expense.findMany({
      where,
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
      select: {
        id: true,
        date: true,
        category: true,
        amount: true,
        note: true,
        receiptKey: true,
        vehicle: { select: { name: true } },
        member: { select: { user: { select: { name: true } } } },
      },
    }),
    db.job.aggregate({
      where: { ...where, status: "DONE" },
      _sum: { paidAmount: true },
    }),
  ]);
  const total = rows.reduce((s, r) => s + r.amount, 0);
  const incomeSum = income._sum.paidAmount ?? 0;
  const diff = incomeSum - total;
  const byCategory = totalsByCategory(rows);
  const qs = (m: string) => `?mesec=${m}${vehicleId ? `&vozilo=${vehicleId}` : ""}`;

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-semibold">Troškovi</h1>
        <div className="flex items-center gap-1">
          <Button asChild variant="outline" size="icon" aria-label="Prethodni mesec">
            <Link href={qs(shiftMonth(month, -1))}>
              <ChevronLeft className="size-4" />
            </Link>
          </Button>
          <span className="min-w-36 text-center font-medium capitalize">{monthLabel(month)}</span>
          <Button asChild variant="outline" size="icon" aria-label="Sledeći mesec">
            <Link href={qs(shiftMonth(month, 1))}>
              <ChevronRight className="size-4" />
            </Link>
          </Button>
        </div>
      </div>

      <form method="get" className="flex flex-wrap items-end gap-2">
        <input type="hidden" name="mesec" value={month} />
        <label className="grid gap-1 text-sm">
          Kombi
          <NativeSelect name="vozilo" defaultValue={vehicleId} className="min-w-56">
            <option value="">Svi troškovi</option>
            {options.vehicles.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name}
              </option>
            ))}
          </NativeSelect>
        </label>
        <Button type="submit" variant="outline">
          Prikaži
        </Button>
      </form>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="bg-card rounded-xl border p-4">
          <p className="text-muted-foreground text-sm">Naplaćeno (završeni poslovi)</p>
          <p className="mt-1 text-2xl font-semibold">{formatRsd(incomeSum)}</p>
        </div>
        <div className="bg-card rounded-xl border p-4">
          <p className="text-muted-foreground text-sm">Troškovi</p>
          <p className="mt-1 text-2xl font-semibold">{formatRsd(total)}</p>
        </div>
        <div className="bg-card rounded-xl border p-4">
          <p className="text-muted-foreground text-sm">{diff >= 0 ? "Plus" : "Minus"}</p>
          <p
            className={`mt-1 text-2xl font-semibold ${diff >= 0 ? "text-emerald-700" : "text-destructive"}`}
          >
            {diff >= 0 ? "+" : "−"}
            {formatRsd(Math.abs(diff))}
          </p>
        </div>
      </div>

      <details className="bg-card rounded-xl border p-4 sm:p-6" open={rows.length === 0}>
        <summary className="cursor-pointer font-semibold">+ Dodaj trošak</summary>
        <div className="mt-4">
          <ExpenseForm
            companyId={company.companyId}
            vehicles={options.vehicles}
            members={options.members}
            initial={{
              date: today,
              category: "FUEL",
              amount: "" as unknown as number,
              vehicleId: vehicleId || null,
              memberId: null,
              note: "",
              receiptKey: null,
            }}
          />
        </div>
      </details>

      {byCategory.length ? (
        <div className="bg-card rounded-xl border p-4">
          <p className="mb-2 font-semibold">Po kategoriji</p>
          <ul className="grid gap-1 text-sm sm:grid-cols-2">
            {byCategory.map((c) => (
              <li key={c.category} className="flex justify-between gap-2 border-b py-1">
                <span>{c.label}</span>
                <span className="font-medium">{formatRsd(c.amount)}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {rows.length === 0 ? (
        <div className="bg-card rounded-xl border p-6 text-center">
          <Wallet className="text-muted-foreground mx-auto size-8" aria-hidden />
          <p className="mt-2">Nema troškova za {monthLabel(month)}</p>
        </div>
      ) : (
        <ul className="bg-card divide-y rounded-xl border">
          {rows.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 p-4">
              <div className="min-w-0 flex-1">
                <p className="font-medium">
                  {expenseCategoryLabel(r.category)}
                  {r.member ? ` – ${r.member.user.name}` : ""}
                </p>
                <p className="text-muted-foreground text-sm">
                  {formatDateOnly(r.date)}
                  {r.vehicle ? ` · ${r.vehicle.name}` : ""}
                  {r.note ? ` · ${r.note}` : ""}
                </p>
              </div>
              {r.receiptKey ? (
                <a
                  href={receiptUrl(r.receiptKey)}
                  target="_blank"
                  rel="noreferrer"
                  className="text-brand inline-flex items-center gap-1 text-sm underline"
                >
                  <Receipt className="size-4" aria-hidden /> Račun
                </a>
              ) : null}
              <span className="font-semibold">{formatRsd(r.amount)}</span>
              <Link href={`/panel/troskovi/${r.id}`} className="text-brand text-sm underline">
                Izmeni
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
