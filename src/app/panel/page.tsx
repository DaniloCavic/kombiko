import { Building2, CalendarDays, Inbox, Star, Truck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { CompanyStatusCard } from "@/components/company/company-status";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { db } from "@/lib/db";
import { addDays, formatDateOnly, fromDateInputValue, todayInBelgrade } from "@/lib/format";
import { weekStart } from "@/lib/jobs";
import { getActiveCompany, requireUser } from "@/lib/permissions";
import { countNewRequests } from "@/server/queries/requests";

export const metadata: Metadata = { title: "Panel" };

const DAY = 24 * 60 * 60 * 1000;

/** Podaci kontrolne table; „sada" se računa ovde, ne u renderu. */
async function loadDashboard(companyId: string) {
  const now = Date.now();
  const company = await db.company.findUniqueOrThrow({
    where: { id: companyId },
    select: {
      id: true,
      slug: true,
      status: true,
      subscription: { select: { status: true } },
      onboardingStep: true,
      rejectReason: true,
      baseLat: true,
      ratingAvg: true,
      ratingCount: true,
      _count: { select: { vehicles: true } },
      vehicles: {
        where: { isActive: true },
        select: {
          name: true,
          documents: {
            where: { expiresAt: { lte: new Date(now + 30 * DAY) } },
            orderBy: { expiresAt: "asc" },
            select: { id: true, type: true, label: true, expiresAt: true },
          },
        },
      },
    },
  });

  const today = todayInBelgrade();
  const [newRequests, jobsThisWeek, jobsToday] = await Promise.all([
    countNewRequests(companyId),
    db.job.count({
      where: {
        companyId,
        status: { in: ["SCHEDULED", "IN_PROGRESS", "DONE"] },
        date: {
          gte: fromDateInputValue(weekStart(today)),
          lte: fromDateInputValue(addDays(weekStart(today), 6)),
        },
      },
    }),
    db.job.count({
      where: {
        companyId,
        status: { in: ["SCHEDULED", "IN_PROGRESS"] },
        date: fromDateInputValue(today),
      },
    }),
  ]);
  return { company, now, newRequests, jobsThisWeek, jobsToday };
}

export default async function PanelHomePage() {
  const user = await requireUser({ returnTo: "/panel" });
  const { active } = await getActiveCompany(user);
  if (!active && user.role === "ADMIN") redirect("/admin");
  const firstName = user.name.split(" ")[0];

  if (!active) {
    return (
      <div className="grid gap-6">
        <h1 className="text-2xl font-semibold">Zdravo, {firstName}</h1>
        <Card>
          <CardHeader>
            <Building2 className="text-brand-accent size-8" aria-hidden />
            <CardTitle>Dodajte svoju firmu</CardTitle>
            <CardDescription>
              Unesite naziv i grad firme, pa podesite profil, vozila i cenovnik. Prvih 30 dana je
              besplatno.
            </CardDescription>
            <Button asChild className="mt-3 w-fit">
              <Link href="/panel/firme/nova">Dodaj firmu</Link>
            </Button>
          </CardHeader>
        </Card>
      </div>
    );
  }

  const { company, now, newRequests, jobsThisWeek, jobsToday } = await loadDashboard(
    active.companyId,
  );
  const reminders = company.vehicles.flatMap((v) =>
    v.documents.map((d) => ({ ...d, vehicle: v.name })),
  );
  const docLabel: Record<string, string> = {
    REGISTRATION: "Registracija",
    INSPECTION: "Tehnički pregled",
    INSURANCE: "Osiguranje",
    OTHER: "Dokument",
  };

  const tiles = [
    { label: "Novi upiti", value: String(newRequests), icon: Inbox, href: "/panel/upiti" },
    {
      label: "Poslovi ove nedelje",
      value: jobsToday ? `${jobsThisWeek} (danas ${jobsToday})` : String(jobsThisWeek),
      icon: CalendarDays,
      href: "/panel/kalendar",
    },
    { label: "Vozila", value: String(company._count.vehicles), icon: Truck },
    {
      label: "Ocena",
      value: company.ratingCount
        ? `${company.ratingAvg.toFixed(1).replace(".", ",")} (${company.ratingCount})`
        : "–",
      icon: Star,
    },
  ];

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-2xl font-semibold">Zdravo, {firstName}</h1>
        <p className="text-muted-foreground">{active.companyName}</p>
      </div>

      {company.baseLat === null && company.onboardingStep >= 2 ? (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm">
          <p className="font-semibold">Upišite adresu baze firme</p>
          <p className="mt-1">
            Klijenti sada traže firme na mapi i po udaljenosti. Dok ne upišete adresu gde stoje
            kombiji, prikazujemo vas u centru grada.{" "}
            <Link href="/panel/profil" className="text-brand font-medium underline">
              Upiši adresu
            </Link>
          </p>
        </div>
      ) : null}

      {company.subscription?.status === "EXPIRED" ? (
        <div className="border-destructive/40 bg-destructive/5 rounded-xl border p-4 text-sm">
          <p className="font-semibold">Profil se ne vidi u pretrazi i ne prima upite</p>
          <p className="mt-1">
            Probni period je već iskorišćen za ovaj PIB ili broj telefona (dobija se jednom). Da bi
            firma bila vidljiva, potreban je paket – izbor paketa i plaćanje stižu uskoro u meniju
            „Paket“. Do tada nam pišite preko stranice Kontakt.
          </p>
        </div>
      ) : null}

      <CompanyStatusCard
        companyId={company.id}
        status={company.status}
        onboardingStep={company.onboardingStep}
        rejectReason={company.rejectReason}
        slug={company.slug}
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tiles.map((t) => {
          const body = (
            <>
              <t.icon className="text-brand-accent size-5" aria-hidden />
              <p className="text-muted-foreground mt-2 text-sm">{t.label}</p>
              <p className="text-xl font-semibold">{t.value}</p>
            </>
          );
          return "href" in t && t.href ? (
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

      <section className="grid gap-2">
        <h2 className="font-semibold">Podsetnici</h2>
        {reminders.length ? (
          <ul className="grid gap-2">
            {reminders.map((r) => (
              <li
                key={r.id}
                className="bg-card flex items-center justify-between gap-3 rounded-lg border p-3 text-sm"
              >
                <span>
                  <b>{r.type === "OTHER" ? (r.label ?? docLabel.OTHER) : docLabel[r.type]}</b> –{" "}
                  {r.vehicle}
                </span>
                <span
                  className={
                    r.expiresAt.getTime() < now
                      ? "text-destructive font-medium"
                      : "text-muted-foreground"
                  }
                >
                  {r.expiresAt.getTime() < now ? "isteklo " : "ističe "}
                  {formatDateOnly(r.expiresAt)}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted-foreground text-sm">
            Nijedan dokument vozila ne ističe u narednih 30 dana.
          </p>
        )}
      </section>
    </div>
  );
}
