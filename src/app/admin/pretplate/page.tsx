import type { Metadata } from "next";
import Link from "next/link";

import {
  ExtendSubscription,
  PaymentAccountForm,
  ProformaActions,
} from "@/components/admin/billing-actions";
import { db } from "@/lib/db";
import { formatDate, formatRsd, plural } from "@/lib/format";
import {
  getSubscriptionState,
  monthlyPriceRsd,
  PLAN_LABELS,
  STATUS_LABELS,
  type SubscriptionStatus,
} from "@/lib/plans";
import { requireAdmin } from "@/lib/permissions";
import { cn } from "@/lib/utils";
import { getGraceDays, getPaymentAccount } from "@/server/services/billing";

export const metadata: Metadata = { title: "Pretplate", robots: { index: false } };

const FILTERS = {
  sve: null,
  probni: "TRIAL",
  aktivni: "ACTIVE",
  mirovanje: "GRACE",
  istekli: "EXPIRED",
} as const satisfies Record<string, SubscriptionStatus | null>;
type FilterKey = keyof typeof FILTERS;
const FILTER_LABELS: Record<FilterKey, string> = {
  sve: "Sve",
  probni: "Probni",
  aktivni: "Aktivni",
  mirovanje: "Mirovanje",
  istekli: "Istekli",
};

const statusTone: Record<SubscriptionStatus, string> = {
  TRIAL: "bg-brand-surface text-brand",
  ACTIVE: "bg-emerald-100 text-emerald-900",
  GRACE: "bg-amber-100 text-amber-950",
  EXPIRED: "bg-red-100 text-red-900",
};

/** A3: pretplate firmi, potvrda uplate po predračunu, ručno produženje, podaci za uplatu. */
export default async function AdminSubscriptionsPage({
  searchParams,
}: PageProps<"/admin/pretplate">) {
  await requireAdmin();
  const { status: statusParam } = await searchParams;
  const filter: FilterKey =
    typeof statusParam === "string" && statusParam in FILTERS ? (statusParam as FilterKey) : "sve";
  const now = new Date();

  const [proformas, subs, invoices, counts, account, graceDays] = await Promise.all([
    db.invoice.findMany({
      where: { kind: "PROFORMA", status: "ISSUED" },
      orderBy: { createdAt: "asc" },
      include: { company: { select: { id: true, name: true } } },
    }),
    db.subscription.findMany({
      where: FILTERS[filter] ? { status: FILTERS[filter] } : {},
      orderBy: [{ currentPeriodEnd: { sort: "asc", nulls: "first" } }, { trialEndsAt: "asc" }],
      take: 200,
      select: {
        status: true,
        planCode: true,
        trialEndsAt: true,
        currentPeriodEnd: true,
        plan: { select: { pricePerVehicleRsd: true } },
        company: {
          select: {
            id: true,
            name: true,
            status: true,
            _count: { select: { vehicles: { where: { isActive: true } } } },
          },
        },
      },
    }),
    db.invoice.findMany({
      where: { kind: "INVOICE" },
      orderBy: { createdAt: "desc" },
      take: 20,
      include: { company: { select: { id: true, name: true } } },
    }),
    db.subscription.groupBy({ by: ["status"], _count: { _all: true } }),
    getPaymentAccount(),
    getGraceDays(),
  ]);
  const countOf = (s: SubscriptionStatus | null) =>
    s
      ? (counts.find((c) => c.status === s)?._count._all ?? 0)
      : counts.reduce((sum, c) => sum + c._count._all, 0);

  return (
    <div className="grid gap-8">
      <h1 className="text-2xl font-semibold">Pretplate</h1>

      <section className="grid gap-3">
        <h2 className="text-lg font-semibold">
          Predračuni koji čekaju uplatu ({proformas.length})
        </h2>
        {proformas.length === 0 ? (
          <p className="text-muted-foreground text-sm">Nema neplaćenih predračuna.</p>
        ) : (
          <ul className="grid gap-3">
            {proformas.map((p) => (
              <li key={p.id} className="bg-card grid gap-3 rounded-xl border p-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <Link
                    href={`/admin/firme/${p.company.id}`}
                    className="font-semibold hover:underline"
                  >
                    {p.company.name}
                  </Link>
                  <span className="text-lg font-semibold">{formatRsd(p.amountRsd)}</span>
                </div>
                <p className="text-muted-foreground text-sm">
                  <a
                    href={`/api/pdf/predracun/${p.id}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-brand font-medium hover:underline"
                  >
                    {p.number}
                  </a>{" "}
                  · {PLAN_LABELS[p.planCode]} · {p.vehicleCount}{" "}
                  {plural(p.vehicleCount, ["vozilo", "vozila", "vozila"])} ×{" "}
                  {p.topUpDays !== null
                    ? `${p.topUpDays} dana (doplata)`
                    : `${p.months} ${plural(p.months, ["mesec", "meseca", "meseci"])}`}{" "}
                  · poziv na broj 97 {p.referenceNumber} · izdat {formatDate(p.createdAt)}
                </p>
                <ProformaActions id={p.id} label={`${p.number} (${formatRsd(p.amountRsd)})`} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="grid gap-3">
        <h2 className="text-lg font-semibold">Firme</h2>
        <nav className="flex gap-2 overflow-x-auto pb-1" aria-label="Status">
          {(Object.keys(FILTERS) as FilterKey[]).map((key) => (
            <Link
              key={key}
              href={key === "sve" ? "/admin/pretplate" : `/admin/pretplate?status=${key}`}
              className={cn(
                "shrink-0 rounded-full border px-3 py-1.5 text-sm",
                key === filter ? "border-brand bg-brand text-white" : "bg-card hover:border-brand",
              )}
            >
              {FILTER_LABELS[key]} <span className="opacity-70">({countOf(FILTERS[key])})</span>
            </Link>
          ))}
        </nav>
        {subs.length === 0 ? (
          <p className="text-muted-foreground text-sm">Nema firmi sa ovim statusom.</p>
        ) : (
          <ul className="grid gap-2">
            {subs.map((s) => {
              const state = getSubscriptionState(s, now, graceDays);
              const vehicles = s.company._count.vehicles;
              return (
                <li
                  key={s.company.id}
                  className="bg-card flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border p-3 text-sm"
                >
                  <div className="grid min-w-48 flex-1 gap-0.5">
                    <Link
                      href={`/admin/firme/${s.company.id}`}
                      className="font-semibold hover:underline"
                    >
                      {s.company.name}
                    </Link>
                    <span className="text-muted-foreground">
                      {state.status === "TRIAL" ? "Probni (Pro)" : PLAN_LABELS[s.planCode]} · do{" "}
                      {formatDate(state.endsAt)} · {vehicles}{" "}
                      {plural(vehicles, ["vozilo", "vozila", "vozila"])} ·{" "}
                      {formatRsd(monthlyPriceRsd(vehicles, s.plan.pricePerVehicleRsd))}/mes.
                      {s.company.status !== "ACTIVE" ? " · firma nije odobrena" : ""}
                    </span>
                  </div>
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-xs font-medium",
                      statusTone[state.status],
                    )}
                  >
                    {STATUS_LABELS[state.status]}
                  </span>
                  <ExtendSubscription companyId={s.company.id} />
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="grid gap-3">
        <h2 className="text-lg font-semibold">Poslednji računi</h2>
        {invoices.length === 0 ? (
          <p className="text-muted-foreground text-sm">Još nema računa.</p>
        ) : (
          <ul className="bg-card divide-y rounded-xl border text-sm">
            {invoices.map((i) => (
              <li key={i.id} className="flex flex-wrap items-center justify-between gap-2 p-3">
                <a
                  href={`/api/pdf/predracun/${i.id}`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-brand font-medium hover:underline"
                >
                  {i.number}
                </a>
                <span className="flex-1">{i.company.name}</span>
                <span className="text-muted-foreground">
                  {i.paidAt ? formatDate(i.paidAt) : ""}
                </span>
                <span className="font-medium">{formatRsd(i.amountRsd)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="bg-card grid gap-3 rounded-xl border p-4">
        <h2 className="text-lg font-semibold">Podaci za uplatu</h2>
        <p className="text-muted-foreground text-sm">
          Pišu se na svaki novi predračun i u IPS QR kod. Bez ispravnog računa QR kod se ne
          prikazuje.
        </p>
        <PaymentAccountForm initial={account} />
      </section>
    </div>
  );
}
