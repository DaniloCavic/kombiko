import type { Metadata } from "next";
import Link from "next/link";

import { NativeSelect } from "@/components/forms/controls";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { formatDate, formatDateOnly, formatRsd, fromDateInputValue } from "@/lib/format";
import { JOB_STATUS_LABELS } from "@/lib/jobs";
import { requireAdmin } from "@/lib/permissions";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Upiti i poslovi", robots: { index: false } };

const REQUEST_STATUS = {
  NEW: "Nov",
  OFFERS: "Ima ponude",
  ACCEPTED: "Prihvaćen",
  EXPIRED: "Istekao",
  CANCELLED: "Otkazan",
} as const;

const str = (v: string | string[] | undefined) => (typeof v === "string" ? v : "");
const isDate = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v);

/** A3: svi upiti i poslovi, filteri po statusu, gradu i datumu prevoza. */
export default async function AdminRequestsPage({ searchParams }: PageProps<"/admin/upiti">) {
  await requireAdmin();
  const sp = await searchParams;
  const view = str(sp.vrsta) === "poslovi" ? "poslovi" : "upiti";
  const status = str(sp.status);
  const cityId = str(sp.grad);
  const from = isDate(str(sp.od)) ? str(sp.od) : "";
  const to = isDate(str(sp.do)) ? str(sp.do) : "";
  const date =
    from || to
      ? {
          ...(from ? { gte: fromDateInputValue(from) } : {}),
          ...(to ? { lte: fromDateInputValue(to) } : {}),
        }
      : undefined;

  const cities = await db.city.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });
  const validCity = cities.some((c) => c.id === cityId) ? cityId : "";

  const requestWhere: Prisma.RequestWhereInput = {
    ...(status in REQUEST_STATUS ? { status: status as keyof typeof REQUEST_STATUS } : {}),
    ...(validCity ? { cityId: validCity } : {}),
    ...(date ? { date } : {}),
  };
  const jobWhere: Prisma.JobWhereInput = {
    ...(status in JOB_STATUS_LABELS ? { status: status as keyof typeof JOB_STATUS_LABELS } : {}),
    ...(validCity ? { company: { cityId: validCity } } : {}),
    ...(date ? { date } : {}),
  };

  const [requests, jobs, requestCount, jobCount] = await Promise.all([
    view === "upiti"
      ? db.request.findMany({
          where: requestWhere,
          orderBy: { createdAt: "desc" },
          take: 200,
          select: {
            id: true,
            publicToken: true,
            status: true,
            date: true,
            createdAt: true,
            customerName: true,
            estimateMin: true,
            estimateMax: true,
            serviceType: { select: { name: true } },
            city: { select: { name: true } },
            targetCompanyId: true,
            selectedCompanyIds: true,
            _count: { select: { recipients: true, offers: true } },
          },
        })
      : [],
    view === "poslovi"
      ? db.job.findMany({
          where: jobWhere,
          orderBy: [{ date: "desc" }, { createdAt: "desc" }],
          take: 200,
          select: {
            id: true,
            title: true,
            status: true,
            date: true,
            agreedAmount: true,
            paidAmount: true,
            requestId: true,
            company: { select: { id: true, name: true } },
          },
        })
      : [],
    db.request.count({ where: requestWhere }),
    db.job.count({ where: jobWhere }),
  ]);

  const statuses = view === "upiti" ? REQUEST_STATUS : JOB_STATUS_LABELS;
  const tabHref = (v: string) => `/admin/upiti?vrsta=${v}`;

  return (
    <div className="grid gap-6">
      <h1 className="text-2xl font-semibold">Upiti i poslovi</h1>
      <nav className="flex gap-2">
        {(
          [
            ["upiti", `Upiti (${requestCount})`],
            ["poslovi", `Poslovi (${jobCount})`],
          ] as const
        ).map(([key, label]) => (
          <Link
            key={key}
            href={tabHref(key)}
            className={cn(
              "rounded-full border px-3 py-1.5 text-sm",
              key === view ? "border-brand bg-brand text-white" : "bg-card hover:border-brand",
            )}
          >
            {label}
          </Link>
        ))}
      </nav>

      <form
        method="get"
        className="bg-card grid gap-3 rounded-xl border p-4 sm:grid-cols-5 sm:items-end"
      >
        <input type="hidden" name="vrsta" value={view} />
        <label className="grid gap-1 text-sm">
          Status
          <NativeSelect name="status" defaultValue={status in statuses ? status : ""}>
            <option value="">Svi</option>
            {Object.entries(statuses).map(([k, l]) => (
              <option key={k} value={k}>
                {l}
              </option>
            ))}
          </NativeSelect>
        </label>
        <label className="grid gap-1 text-sm">
          Grad
          <NativeSelect name="grad" defaultValue={validCity}>
            <option value="">Svi</option>
            {cities.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </NativeSelect>
        </label>
        <label className="grid gap-1 text-sm">
          Datum prevoza od
          <Input type="date" name="od" defaultValue={from} />
        </label>
        <label className="grid gap-1 text-sm">
          do
          <Input type="date" name="do" defaultValue={to} />
        </label>
        <Button type="submit">Prikaži</Button>
      </form>

      {view === "upiti" ? (
        requests.length === 0 ? (
          <p className="text-muted-foreground">Nema upita za ove filtere.</p>
        ) : (
          <ul className="bg-card divide-y rounded-xl border">
            {requests.map((r) => (
              <li
                key={r.id}
                className="flex flex-wrap items-center justify-between gap-2 p-3 text-sm"
              >
                <div>
                  <p className="font-medium">
                    {r.serviceType.name} · {r.city.name} · {formatDateOnly(r.date)}
                  </p>
                  <p className="text-muted-foreground">
                    {r.customerName} · poslat {formatDate(r.createdAt)} · {r._count.recipients}{" "}
                    firmi · {r._count.offers} ponuda
                    {r.targetCompanyId
                      ? " · upit jednoj firmi"
                      : r.selectedCompanyIds.length
                        ? " · izabrane firme"
                        : ""}
                    {r.estimateMin && r.estimateMax
                      ? ` · okvirno ${formatRsd(r.estimateMin)} – ${formatRsd(r.estimateMax)}`
                      : ""}
                  </p>
                </div>
                <span className="flex items-center gap-3">
                  <span className="rounded-full border px-2 py-0.5 text-xs">
                    {REQUEST_STATUS[r.status]}
                  </span>
                  <Link
                    href={`/upit/${r.publicToken}`}
                    target="_blank"
                    className="text-brand underline"
                  >
                    Otvori
                  </Link>
                </span>
              </li>
            ))}
          </ul>
        )
      ) : jobs.length === 0 ? (
        <p className="text-muted-foreground">Nema poslova za ove filtere.</p>
      ) : (
        <ul className="bg-card divide-y rounded-xl border">
          {jobs.map((j) => (
            <li
              key={j.id}
              className="flex flex-wrap items-center justify-between gap-2 p-3 text-sm"
            >
              <div>
                <p className="font-medium">{j.title}</p>
                <p className="text-muted-foreground">
                  <Link href={`/admin/firme/${j.company.id}`} className="underline">
                    {j.company.name}
                  </Link>{" "}
                  · {formatDateOnly(j.date)} · {j.requestId ? "sa Kombika" : "ručno dodat"}
                  {j.paidAmount !== null
                    ? ` · naplaćeno ${formatRsd(j.paidAmount)}`
                    : j.agreedAmount !== null
                      ? ` · dogovoreno ${formatRsd(j.agreedAmount)}`
                      : ""}
                </p>
              </div>
              <span className="rounded-full border px-2 py-0.5 text-xs">
                {JOB_STATUS_LABELS[j.status]}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
