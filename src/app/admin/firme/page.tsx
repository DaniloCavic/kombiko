import type { Metadata } from "next";
import Link from "next/link";

import { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { requireAdmin } from "@/lib/permissions";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Firme", robots: { index: false } };

const TABS = {
  sve: { label: "Sve", where: {} },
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
  const { status, q: rawQ } = await searchParams;
  const q = typeof rawQ === "string" ? rawQ.trim().slice(0, 60) : "";
  const tab: TabKey =
    typeof status === "string" && status in TABS ? (status as TabKey) : q ? "sve" : "na-cekanju";
  // A2: pretraga po nazivu, emailu, telefonu ili PIB-u.
  const search: Prisma.CompanyWhereInput = q
    ? {
        OR: [
          { name: { contains: q, mode: "insensitive" } },
          { email: { contains: q, mode: "insensitive" } },
          { pib: { contains: q } },
          { phone: { contains: q.replace(/\D/g, "").replace(/^0/, "") || q } },
        ],
      }
    : {};

  const [counts, companies] = await Promise.all([
    Promise.all(
      Object.values(TABS).map((t) => db.company.count({ where: { AND: [t.where, search] } })),
    ),
    db.company.findMany({
      where: { AND: [TABS[tab].where, search] },
      orderBy: { createdAt: tab === "na-cekanju" ? "asc" : "desc" },
      take: 100,
      select: {
        id: true,
        name: true,
        createdAt: true,
        onboardingStep: true,
        isVerified: true,
        isFeatured: true,
        status: true,
        pib: true,
        city: { select: { name: true } },
        _count: { select: { vehicles: true } },
      },
    }),
  ]);

  return (
    <div className="grid gap-6">
      <h1 className="text-2xl font-semibold">Firme</h1>
      <form method="get" className="flex gap-2">
        <input type="hidden" name="status" value={tab} />
        <input
          name="q"
          defaultValue={q}
          placeholder="Naziv, email, telefon ili PIB"
          aria-label="Pretraga firmi"
          className="border-input h-10 w-full rounded-md border bg-white px-3 text-sm"
        />
        <button type="submit" className="bg-brand rounded-md px-4 text-sm text-white">
          Traži
        </button>
      </form>
      <nav className="flex gap-2 overflow-x-auto pb-1" aria-label="Status firmi">
        {(Object.keys(TABS) as TabKey[]).map((key, i) => (
          <Link
            key={key}
            href={`/admin/firme?status=${key}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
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
                  {c.isFeatured ? (
                    <span className="text-brand-accent ml-2 text-xs">Istaknuta</span>
                  ) : null}
                  {c.status === "BLOCKED" ? (
                    <span className="text-destructive ml-2 text-xs">Blokirana</span>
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
