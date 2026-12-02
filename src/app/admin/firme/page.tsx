import type { Metadata } from "next";
import Link from "next/link";

import { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { requireAdmin } from "@/lib/permissions";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Firme", robots: { index: false } };

const TABS = {
  "na-cekanju": {
    label: "Na čekanju",
    where: { status: "PENDING", onboardingStep: { gte: 4 }, rejectReason: null },
  },
  podesavanje: { label: "U podešavanju", where: { status: "PENDING", onboardingStep: { lt: 4 } } },
  vracene: { label: "Vraćene", where: { status: "PENDING", rejectReason: { not: null } } },
  aktivne: { label: "Aktivne", where: { status: "ACTIVE" } },
  blokirane: { label: "Blokirane", where: { status: "BLOCKED" } },
} satisfies Record<string, { label: string; where: Prisma.CompanyWhereInput }>;

type TabKey = keyof typeof TABS;

export default async function AdminCompaniesPage({ searchParams }: PageProps<"/admin/firme">) {
  await requireAdmin();
  const { status } = await searchParams;
  const tab: TabKey =
    typeof status === "string" && status in TABS ? (status as TabKey) : "na-cekanju";

  const [counts, companies] = await Promise.all([
    Promise.all(Object.values(TABS).map((t) => db.company.count({ where: t.where }))),
    db.company.findMany({
      where: TABS[tab].where,
      orderBy: { createdAt: tab === "na-cekanju" ? "asc" : "desc" },
      take: 100,
      select: {
        id: true,
        name: true,
        createdAt: true,
        onboardingStep: true,
        isVerified: true,
        pib: true,
        city: { select: { name: true } },
        _count: { select: { vehicles: true } },
      },
    }),
  ]);

  return (
    <div className="grid gap-6">
      <h1 className="text-2xl font-semibold">Firme</h1>
      <nav className="flex gap-2 overflow-x-auto pb-1" aria-label="Status firmi">
        {(Object.keys(TABS) as TabKey[]).map((key, i) => (
          <Link
            key={key}
            href={`/admin/firme?status=${key}`}
            className={cn(
              "shrink-0 rounded-full border px-3 py-1.5 text-sm",
              key === tab ? "border-brand bg-brand text-white" : "bg-card hover:border-brand",
            )}
          >
            {TABS[key].label} <span className="opacity-70">({counts[i]})</span>
          </Link>
        ))}
      </nav>

      {companies.length === 0 ? (
        <p className="text-muted-foreground">Nema firmi u ovoj grupi.</p>
      ) : (
        <ul className="grid gap-2">
          {companies.map((c) => (
            <li key={c.id}>
              <Link
                href={`/admin/firme/${c.id}`}
                className="bg-card hover:border-brand flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3"
              >
                <span>
                  <b>{c.name}</b> <span className="text-muted-foreground">· {c.city.name}</span>
                  {c.isVerified ? (
                    <span className="text-brand ml-2 text-xs">Registrovana</span>
                  ) : null}
                </span>
                <span className="text-muted-foreground text-sm">
                  {c._count.vehicles} vozila · korak {c.onboardingStep}/4 ·{" "}
                  {c.pib ? `PIB ${c.pib}` : "bez PIB-a"} · {formatDate(c.createdAt)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
