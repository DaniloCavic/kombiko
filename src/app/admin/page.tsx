import type { Metadata } from "next";
import Link from "next/link";

import { db } from "@/lib/db";
import { todayInBelgrade } from "@/lib/format";
import { requireAdmin } from "@/lib/permissions";
import { STATUS_LABELS } from "@/lib/plans";
import { averageMinutes, dailyCounts, formatDuration, percent } from "@/lib/stats";

export const metadata: Metadata = { title: "Pregled", robots: { index: false } };

const DAY = 24 * 60 * 60 * 1000;
const DAYS = 14;

/** A6: statistika platforme. */
async function loadStats() {
  const now = Date.now();
  const since30 = new Date(now - 30 * DAY);
  const since14 = new Date(now - DAYS * DAY);
  const [
    pending,
    companies,
    activeCompanies,
    bySub,
    requests14,
    requests30,
    jobsAccepted,
    openDisputes,
  ] = await Promise.all([
    db.company.count({
      where: { status: "PENDING", onboardingStep: { gte: 4 }, rejectReason: null },
    }),
    db.company.count(),
    // Aktivna firma = neko iz firme (vlasnik, dispečer ili vozač) se prijavio u poslednjih 30 dana.
    db.company.count({
      where: {
        members: { some: { user: { sessions: { some: { updatedAt: { gte: since30 } } } } } },
      },
    }),
    db.subscription.groupBy({ by: ["status"], _count: { _all: true } }),
    db.request.findMany({ where: { createdAt: { gte: since14 } }, select: { createdAt: true } }),
    db.request.findMany({
      where: { createdAt: { gte: since30 } },
      select: {
        createdAt: true,
        offers: { orderBy: { createdAt: "asc" }, take: 1, select: { createdAt: true } },
      },
    }),
    db.job.count({ where: { requestId: { not: null }, createdAt: { gte: since30 } } }),
    db.dispute.count({ where: { status: "OPEN" } }),
  ]);

  const withOffer = requests30.filter((r) => r.offers.length > 0);
  const fmt = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Belgrade" });
  return {
    pending,
    companies,
    activeCompanies,
    bySub: bySub.map((s) => ({ status: s.status, count: s._count._all })),
    perDay: dailyCounts(
      requests14.map((r) => fmt.format(r.createdAt)),
      todayInBelgrade(),
      DAYS,
    ),
    requests30: requests30.length,
    offerPct: percent(withOffer.length, requests30.length),
    firstOffer: averageMinutes(
      withOffer.map((r) => ({ from: r.createdAt, to: r.offers[0].createdAt })),
    ),
    jobsAccepted,
    openDisputes,
  };
}

export default async function AdminHomePage() {
  await requireAdmin();
  const s = await loadStats();
  const max = Math.max(1, ...s.perDay.map((d) => d.count));

  const tiles = [
    { label: "Firme na čekanju", value: String(s.pending), href: "/admin/firme?status=na-cekanju" },
    { label: "Ukupno firmi", value: String(s.companies), href: "/admin/firme?status=sve" },
    { label: "Aktivne u 30 dana", value: String(s.activeCompanies) },
    { label: "Otvoreni sporovi", value: String(s.openDisputes), href: "/admin/ocene" },
    { label: "Upiti (30 dana)", value: String(s.requests30), href: "/admin/upiti" },
    { label: "Upiti sa ponudom", value: s.offerPct === null ? "–" : `${s.offerPct}%` },
    {
      label: "Prosečno do prve ponude",
      value: s.firstOffer === null ? "–" : formatDuration(s.firstOffer),
    },
    {
      label: "Prihvaćeni poslovi (30 dana)",
      value: String(s.jobsAccepted),
      href: "/admin/upiti?vrsta=poslovi",
    },
  ];

  return (
    <div className="grid gap-6">
      <h1 className="text-2xl font-semibold">Admin pregled</h1>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tiles.map((t) => {
          const body = (
            <>
              <p className="text-muted-foreground text-sm">{t.label}</p>
              <p className="mt-1 text-2xl font-semibold">{t.value}</p>
            </>
          );
          return t.href ? (
            <Link
              key={t.label}
              href={t.href}
              className="bg-card hover:border-brand rounded-xl border p-4"
            >
              {body}
            </Link>
          ) : (
            <div key={t.label} className="bg-card rounded-xl border p-4">
              {body}
            </div>
          );
        })}
      </div>

      <section className="bg-card rounded-xl border p-4">
        <h2 className="font-semibold">Firme po statusu pretplate</h2>
        <ul className="mt-2 flex flex-wrap gap-3 text-sm">
          {s.bySub.map((b) => (
            <li key={b.status} className="rounded-full border px-3 py-1">
              {STATUS_LABELS[b.status]}: <b>{b.count}</b>
            </li>
          ))}
        </ul>
      </section>

      <section className="bg-card rounded-xl border p-4">
        <h2 className="font-semibold">Upiti po danu (poslednjih {DAYS} dana)</h2>
        <div className="mt-4 flex h-40 items-end gap-1" role="img" aria-label="Broj upita po danu">
          {s.perDay.map((d) => (
            <div key={d.day} className="flex flex-1 flex-col items-center gap-1">
              <span className="text-xs font-medium">{d.count || ""}</span>
              <div
                className="bg-brand w-full rounded-t"
                style={{ height: `${(d.count / max) * 100}%`, minHeight: d.count ? 4 : 1 }}
                title={`${d.day.split("-").reverse().join(".")}.: ${d.count}`}
              />
              <span className="text-muted-foreground text-[10px]">{d.day.slice(8)}.</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
