import Link from "next/link";

import { JobCard } from "@/components/jobs/job-card";
import {
  addDays,
  formatDateOnly,
  formatRsd,
  todayInBelgrade,
  toDateInputValue,
} from "@/lib/format";
import { weekdayName } from "@/lib/jobs";
import { requireDriver } from "@/lib/permissions";
import { cn } from "@/lib/utils";
import { driverDaySettlement, driverJobsBetween } from "@/server/queries/jobs";

export const dynamic = "force-dynamic";

const TABS = { danas: "Danas", nedelja: "7 dana", naredni: "Svi naredni" } as const;
type Tab = keyof typeof TABS;

/** Vozač: poslovi za danas, narednih 7 dana i svi naredni. */
export default async function DriverJobsPage({ searchParams }: PageProps<"/vozac">) {
  const d = await requireDriver();
  const { prikaz } = await searchParams;
  const tab: Tab = typeof prikaz === "string" && prikaz in TABS ? (prikaz as Tab) : "danas";
  const today = todayInBelgrade();
  const to = tab === "danas" ? today : tab === "nedelja" ? addDays(today, 6) : null;
  const [jobs, settlement] = await Promise.all([
    driverJobsBetween(d.companyId, d.memberId, today, to),
    driverDaySettlement(d.companyId, d.memberId, today),
  ]);

  const days = new Map<string, typeof jobs>();
  for (const j of jobs) {
    const key = toDateInputValue(j.date);
    days.set(key, [...(days.get(key) ?? []), j]);
  }
  const nextId = (days.get(today) ?? []).find(
    (j) => j.status === "SCHEDULED" || j.status === "IN_PROGRESS",
  )?.id;

  return (
    <>
      <nav className="flex gap-2" aria-label="Prikaz">
        {(Object.keys(TABS) as Tab[]).map((key) => (
          <Link
            key={key}
            href={key === "danas" ? "/vozac" : `/vozac?prikaz=${key}`}
            className={cn(
              "rounded-full border px-3 py-1.5 text-sm",
              key === tab ? "border-brand bg-brand text-white" : "bg-card",
            )}
          >
            {TABS[key]}
          </Link>
        ))}
      </nav>

      {settlement.jobs > 0 ? (
        <section className="bg-card grid gap-1 rounded-xl border p-4 text-sm">
          <h2 className="font-semibold">Za razduženje danas</h2>
          <p>
            Gotovina kod vas: <b className="text-base">{formatRsd(settlement.cash)}</b>
          </p>
          <p>Uplata na račun: {formatRsd(settlement.bank)}</p>
          {settlement.other > 0 ? <p>Drugo: {formatRsd(settlement.other)}</p> : null}
          <p className="text-muted-foreground">Završenih poslova: {settlement.jobs}</p>
        </section>
      ) : null}

      {jobs.length === 0 ? (
        <p className="bg-card text-muted-foreground rounded-xl border p-6 text-center">
          {tab === "danas" ? "Danas nemate dodeljenih poslova." : "Nema dodeljenih poslova."}
        </p>
      ) : (
        [...days.entries()].map(([day, list]) => (
          <section key={day} className="grid gap-3">
            <h2 className="font-semibold">
              {day === today ? "Danas" : weekdayName(day)}, {formatDateOnly(day)}
            </h2>
            {list.map((job, i) => (
              <JobCard
                key={job.id}
                job={job}
                companyId={d.companyId}
                index={i}
                next={job.id === nextId}
                driver
                withActions={day === today}
              />
            ))}
          </section>
        ))
      )}
    </>
  );
}
