import { db } from "@/lib/db";
import { expenseCategoryLabel, monthRange, parseMonth } from "@/lib/expenses";
import { formatDateOnly, fromDateInputValue, todayInBelgrade } from "@/lib/format";
import { JOB_STATUS_LABELS, paymentMethodLabel } from "@/lib/jobs";
import { getActiveCompany, getCurrentUser } from "@/lib/permissions";
import { hasFeature } from "@/lib/plans";
import { toCsv } from "@/lib/stats";

export const dynamic = "force-dynamic";

/** Pro (`advanced_stats`): izvoz poslova ili troškova aktivne firme za mesec, CSV za Excel. */
export async function GET(request: Request, { params }: { params: Promise<{ vrsta: string }> }) {
  const user = await getCurrentUser();
  if (!user) return new Response("Prijavite se ponovo.", { status: 401 });
  const { active } = await getActiveCompany(user);
  if (!active) return new Response("Nemate firmu.", { status: 403 });
  const sub = await db.subscription.findUnique({
    where: { companyId: active.companyId },
    select: { planCode: true, status: true },
  });
  if (!hasFeature(sub, "advanced_stats"))
    return new Response("Izvoz u CSV je deo Pro paketa.", { status: 403 });

  const { vrsta } = await params;
  const month =
    parseMonth(new URL(request.url).searchParams.get("mesec")) ?? todayInBelgrade().slice(0, 7);
  const range = monthRange(month);
  const date = { gte: fromDateInputValue(range.from), lte: fromDateInputValue(range.to) };

  let csv: string;
  if (vrsta === "poslovi") {
    const jobs = await db.job.findMany({
      where: { companyId: active.companyId, date },
      orderBy: [{ date: "asc" }, { time: "asc" }],
      select: {
        date: true,
        time: true,
        title: true,
        status: true,
        agreedAmount: true,
        paidAmount: true,
        paymentMethod: true,
        customer: { select: { name: true } },
        vehicle: { select: { name: true, plate: true } },
        driver: { select: { user: { select: { name: true } } } },
      },
    });
    csv = toCsv(
      [
        "Datum",
        "Vreme",
        "Posao",
        "Klijent",
        "Kombi",
        "Tablice",
        "Vozač",
        "Status",
        "Dogovoreno (din)",
        "Naplaćeno (din)",
        "Način plaćanja",
      ],
      jobs.map((j) => [
        formatDateOnly(j.date),
        j.time,
        j.title,
        j.customer?.name,
        j.vehicle?.name,
        j.vehicle?.plate,
        j.driver?.user.name,
        JOB_STATUS_LABELS[j.status],
        j.agreedAmount,
        j.paidAmount,
        paymentMethodLabel(j.paymentMethod),
      ]),
    );
  } else if (vrsta === "troskovi") {
    const rows = await db.expense.findMany({
      where: { companyId: active.companyId, date },
      orderBy: { date: "asc" },
      select: {
        date: true,
        category: true,
        amount: true,
        note: true,
        vehicle: { select: { name: true } },
        member: { select: { user: { select: { name: true } } } },
      },
    });
    csv = toCsv(
      ["Datum", "Kategorija", "Iznos (din)", "Kombi", "Plata za", "Napomena"],
      rows.map((r) => [
        formatDateOnly(r.date),
        expenseCategoryLabel(r.category),
        r.amount,
        r.vehicle?.name,
        r.member?.user.name,
        r.note,
      ]),
    );
  } else {
    return new Response("Not found", { status: 404 });
  }

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="kombiko-${vrsta}-${month}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
