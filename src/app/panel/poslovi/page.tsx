import { ClipboardList, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { JobStatusBadge } from "@/components/jobs/job-card";
import { Button } from "@/components/ui/button";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { formatDateOnly, formatRsd, fromDateInputValue, todayInBelgrade } from "@/lib/format";
import { type JobStatusKey } from "@/lib/jobs";
import { requireActiveCompany } from "@/lib/permissions";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Poslovi" };

const TABS = {
  predstojeci: "Predstojeći",
  zavrseni: "Završeni",
  otkazani: "Otkazani",
} as const;
type Tab = keyof typeof TABS;

/** F7: svi poslovi firme (iz Kombika i ručno dodati). */
export default async function JobsPage({ searchParams }: PageProps<"/panel/poslovi">) {
  const { company } = await requireActiveCompany("/panel/poslovi");
  const { tab: raw } = await searchParams;
  const tab: Tab = typeof raw === "string" && raw in TABS ? (raw as Tab) : "predstojeci";
  const today = fromDateInputValue(todayInBelgrade());

  const where: Prisma.JobWhereInput =
    tab === "predstojeci"
      ? { status: { in: ["SCHEDULED", "IN_PROGRESS"] } }
      : tab === "zavrseni"
        ? { status: "DONE" }
        : { status: "CANCELLED" };
  const jobs = await db.job.findMany({
    where: { companyId: company.companyId, ...where },
    orderBy: tab === "predstojeci" ? [{ date: "asc" }, { time: "asc" }] : [{ date: "desc" }],
    take: 200,
    select: {
      id: true,
      title: true,
      date: true,
      time: true,
      status: true,
      agreedAmount: true,
      paidAmount: true,
      requestId: true,
      customer: { select: { name: true } },
      vehicle: { select: { name: true } },
    },
  });

  return (
    <div className="grid gap-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Poslovi</h1>
        <Button asChild>
          <Link href="/panel/poslovi/novi">
            <Plus /> Novi posao
          </Link>
        </Button>
      </div>
      <nav className="flex gap-1 text-sm">
        {(Object.keys(TABS) as Tab[]).map((t) => (
          <Link
            key={t}
            href={t === "predstojeci" ? "/panel/poslovi" : `/panel/poslovi?tab=${t}`}
            className={cn(
              "rounded-full border px-3 py-1",
              tab === t && "border-brand bg-brand text-white",
            )}
          >
            {TABS[t]}
          </Link>
        ))}
      </nav>

      {jobs.length === 0 ? (
        <div className="bg-card rounded-xl border p-6 text-center">
          <ClipboardList className="text-muted-foreground mx-auto size-8" aria-hidden />
          <p className="mt-2">
            {tab === "predstojeci" ? "Nema zakazanih poslova." : "Ovde još nema poslova."}
          </p>
          {tab === "predstojeci" ? (
            <p className="text-muted-foreground mt-1 text-sm">
              Posao nastaje kad klijent prihvati vašu ponudu, a poslove dogovorene telefonom
              dodajete dugmetom „Novi posao“.
            </p>
          ) : null}
        </div>
      ) : (
        <ul className="grid gap-2">
          {jobs.map((j) => {
            const late = tab === "predstojeci" && j.date < today;
            return (
              <li key={j.id}>
                <Link
                  href={`/panel/poslovi/${j.id}`}
                  className="bg-card hover:border-brand grid gap-1 rounded-xl border p-3 text-sm"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-semibold">{j.title}</span>
                    <JobStatusBadge status={j.status as JobStatusKey} />
                  </div>
                  <p className={cn(late && "text-destructive")}>
                    {formatDateOnly(j.date)}
                    {j.time ? ` u ${j.time}` : ""}
                    {late ? " – nije označen kao završen" : ""}
                  </p>
                  <p className="text-muted-foreground">
                    {[
                      j.customer?.name,
                      j.vehicle?.name,
                      j.status === "DONE" && j.paidAmount !== null
                        ? `naplaćeno ${formatRsd(j.paidAmount)}`
                        : j.agreedAmount !== null
                          ? formatRsd(j.agreedAmount)
                          : null,
                      j.requestId ? "preko Kombika" : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
