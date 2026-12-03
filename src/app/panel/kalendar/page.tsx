import { ChevronLeft, ChevronRight, FileDown, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { JobCard, JobStatusBadge } from "@/components/jobs/job-card";
import { Button } from "@/components/ui/button";
import { db } from "@/lib/db";
import {
  addDays,
  formatDateOnly,
  formatRsd,
  fromDateInputValue,
  plural,
  todayInBelgrade,
  toDateInputValue,
} from "@/lib/format";
import { WEEKDAY_SHORT, weekDays, weekdayName } from "@/lib/jobs";
import { requireActiveCompany } from "@/lib/permissions";
import { cn } from "@/lib/utils";
import { jobsBetween } from "@/server/queries/jobs";

export const metadata: Metadata = { title: "Kalendar" };

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** F7: plan dana (za vozača, sa čekiranjem) i pregled nedelje. */
export default async function CalendarPage({ searchParams }: PageProps<"/panel/kalendar">) {
  const { company } = await requireActiveCompany("/panel/kalendar");
  const sp = await searchParams;
  const today = todayInBelgrade();
  const day = typeof sp.dan === "string" && DATE_RE.test(sp.dan) ? sp.dan : today;
  const week = sp.prikaz === "nedelja";
  const vehicles = await db.vehicle.findMany({
    where: { companyId: company.companyId, isActive: true },
    orderBy: { createdAt: "asc" },
    select: { id: true, name: true },
  });
  const vehicleId =
    typeof sp.vozilo === "string" && vehicles.some((v) => v.id === sp.vozilo)
      ? sp.vozilo
      : undefined;

  const href = (params: { dan?: string; prikaz?: string | null; vozilo?: string | null }) => {
    const q = new URLSearchParams();
    const d = params.dan ?? day;
    if (d !== today) q.set("dan", d);
    const p = params.prikaz === undefined ? (week ? "nedelja" : null) : params.prikaz;
    if (p) q.set("prikaz", p);
    const v = params.vozilo === undefined ? vehicleId : params.vozilo;
    if (v) q.set("vozilo", v);
    const s = q.toString();
    return `/panel/kalendar${s ? `?${s}` : ""}`;
  };

  const days = week ? weekDays(day) : [day];
  const jobs = await jobsBetween(company.companyId, days[0], days[days.length - 1], vehicleId);
  const step = week ? 7 : 1;

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-semibold">Kalendar</h1>
        <div className="flex gap-1 text-sm">
          <Link
            href={href({ prikaz: null })}
            className={cn(
              "rounded-full border px-3 py-1",
              !week && "border-brand bg-brand text-white",
            )}
          >
            Dan
          </Link>
          <Link
            href={href({ prikaz: "nedelja" })}
            className={cn(
              "rounded-full border px-3 py-1",
              week && "border-brand bg-brand text-white",
            )}
          >
            Nedelja
          </Link>
        </div>
      </div>

      <div className="bg-card flex items-center justify-between gap-2 rounded-xl border p-2">
        <Button asChild variant="ghost" size="icon" aria-label="Prethodno">
          <Link href={href({ dan: addDays(day, -step) })}>
            <ChevronLeft />
          </Link>
        </Button>
        <div className="text-center">
          <p className="font-semibold">
            {week
              ? `${formatDateOnly(fromDateInputValue(days[0]))} – ${formatDateOnly(fromDateInputValue(days[6]))}`
              : `${weekdayName(day)}, ${formatDateOnly(fromDateInputValue(day))}`}
          </p>
          {(week ? !days.includes(today) : day !== today) ? (
            <Link href={href({ dan: today })} className="text-brand text-xs underline">
              Danas
            </Link>
          ) : (
            <p className="text-muted-foreground text-xs">{week ? "Ova nedelja" : "Danas"}</p>
          )}
        </div>
        <Button asChild variant="ghost" size="icon" aria-label="Sledeće">
          <Link href={href({ dan: addDays(day, step) })}>
            <ChevronRight />
          </Link>
        </Button>
      </div>

      {vehicles.length > 1 ? (
        <nav className="flex gap-2 overflow-x-auto pb-1 text-sm" aria-label="Vozilo">
          <Link
            href={href({ vozilo: null })}
            className={cn(
              "shrink-0 rounded-full border px-3 py-1",
              !vehicleId && "border-brand bg-brand text-white",
            )}
          >
            Sva vozila
          </Link>
          {vehicles.map((v) => (
            <Link
              key={v.id}
              href={href({ vozilo: v.id })}
              className={cn(
                "shrink-0 rounded-full border px-3 py-1",
                vehicleId === v.id && "border-brand bg-brand text-white",
              )}
            >
              {v.name}
            </Link>
          ))}
        </nav>
      ) : null}

      {week ? (
        <div className="grid gap-2 md:grid-cols-7">
          {days.map((d, i) => {
            const list = jobs.filter((j) => toDateInputValue(j.date) === d);
            return (
              <Link
                key={d}
                href={href({ dan: d, prikaz: null })}
                className={cn(
                  "bg-card hover:border-brand grid content-start gap-1 rounded-xl border p-3 text-sm",
                  d === today && "border-brand-accent",
                )}
              >
                <p className="font-semibold">
                  {WEEKDAY_SHORT[i]} {d.slice(8, 10)}.{d.slice(5, 7)}.
                  <span className="text-muted-foreground ml-1 font-normal md:ml-0 md:block">
                    {list.length
                      ? `${list.length} ${plural(list.length, ["posao", "posla", "poslova"])}`
                      : "slobodno"}
                  </span>
                </p>
                {list.map((j) => (
                  <div key={j.id} className="grid gap-0.5 border-t pt-1">
                    <span className="truncate">
                      {j.time ?? "–"} {j.title}
                    </span>
                    <JobStatusBadge status={j.status} />
                  </div>
                ))}
              </Link>
            );
          })}
        </div>
      ) : (
        <DayPlan jobs={jobs} companyId={company.companyId} day={day} vehicleId={vehicleId} />
      )}
    </div>
  );
}

function DayPlan({
  jobs,
  companyId,
  day,
  vehicleId,
}: {
  jobs: Awaited<ReturnType<typeof jobsBetween>>;
  companyId: string;
  day: string;
  vehicleId?: string;
}) {
  const active = jobs.filter((j) => j.status !== "CANCELLED");
  const done = active.filter((j) => j.status === "DONE").length;
  const next = jobs.find((j) => j.status === "SCHEDULED" || j.status === "IN_PROGRESS");
  const planned = active.reduce((s, j) => s + (j.agreedAmount ?? 0), 0);
  const pdf = `/api/pdf/dan?datum=${day}${vehicleId ? `&vozilo=${vehicleId}` : ""}`;

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <p className="text-muted-foreground">
          {active.length
            ? `${done} od ${active.length} završeno${planned ? ` · ukupno ${formatRsd(planned)}` : ""}`
            : "Nema poslova za ovaj dan."}
        </p>
        <div className="flex gap-2">
          {active.length ? (
            <Button asChild variant="outline" size="sm">
              <a href={pdf} target="_blank" rel="noreferrer">
                <FileDown /> Plan dana (PDF)
              </a>
            </Button>
          ) : null}
          <Button asChild size="sm">
            <Link href={`/panel/poslovi/novi?datum=${day}`}>
              <Plus /> Posao
            </Link>
          </Button>
        </div>
      </div>
      {jobs.map((j, i) => (
        <JobCard key={j.id} job={j} companyId={companyId} index={i} next={j.id === next?.id} />
      ))}
    </div>
  );
}
