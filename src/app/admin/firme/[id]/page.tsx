import { ExternalLink } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { CompanyAdminControls } from "@/components/admin/company-admin-controls";
import { CompanyReviewActions } from "@/components/admin/company-review-actions";
import { Badge } from "@/components/ui/badge";
import { capabilityLabel } from "@/lib/cargo";
import { radiusLabel } from "@/lib/coverage";
import { db } from "@/lib/db";
import { publicFileUrl } from "@/lib/files";
import { formatDate, formatDateOnly, formatRsd } from "@/lib/format";
import { requireAdmin } from "@/lib/permissions";
import { VEHICLE_DOCUMENT_TYPES } from "@/lib/validation/vehicle";

const docLabel = (type: string) =>
  VEHICLE_DOCUMENT_TYPES.find((t) => t.key === type)?.label ?? type;

export const metadata: Metadata = { title: "Firma", robots: { index: false } };

const subscriptionLabel = {
  TRIAL: "Probni period",
  ACTIVE: "Aktivna",
  GRACE: "Grace",
  EXPIRED: "Istekla",
} as const;
const statusLabel = { PENDING: "Na čekanju", ACTIVE: "Aktivna", BLOCKED: "Blokirana" } as const;

export default async function AdminCompanyPage({ params }: PageProps<"/admin/firme/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const company = await db.company
    .findUnique({
      where: { id },
      include: {
        city: true,
        members: {
          include: {
            user: { select: { name: true, email: true, phone: true, emailVerified: true } },
          },
        },
        services: { include: { serviceType: true } },
        vehicles: { include: { documents: true } },
        priceList: true,
        subscription: true,
      },
    })
    .catch(() => null);
  if (!company) notFound();
  const [vehicleAnswers, drivers] = await Promise.all([
    db.review.groupBy({
      by: ["vehicleMatched"],
      where: { companyId: id, vehicleMatched: { not: null } },
      _count: { _all: true },
    }),
    db.companyMember.count({ where: { companyId: id, role: "DRIVER", isActive: true } }),
  ]);
  const mismatches = vehicleAnswers.find((a) => a.vehicleMatched === false)?._count._all ?? 0;
  const vehicleAnswered = vehicleAnswers.reduce((sum, a) => sum + a._count._all, 0);

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          {company.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={publicFileUrl(company.logoUrl)!}
              alt=""
              className="size-14 rounded-lg border object-cover"
            />
          ) : null}
          <div>
            <h1 className="text-2xl font-semibold">{company.name}</h1>
            <div className="flex flex-wrap gap-2 text-sm">
              <Badge variant="outline">{statusLabel[company.status]}</Badge>
              {company.isVerified ? <Badge>Registrovana firma</Badge> : null}
              {company.subscription ? (
                <Badge variant="secondary">
                  {subscriptionLabel[company.subscription.status]} · {company.subscription.planCode}
                </Badge>
              ) : null}
            </div>
          </div>
        </div>
        <Link
          href={`/f/${company.slug}`}
          className="text-brand inline-flex items-center gap-1 text-sm underline"
        >
          Profil <ExternalLink className="size-4" aria-hidden />
        </Link>
      </div>

      <CompanyReviewActions
        companyId={company.id}
        status={company.status}
        isVerified={company.isVerified}
        rejectReason={company.rejectReason}
        ready={company.onboardingStep >= 4}
        pib={company.pib}
      />

      <CompanyAdminControls
        companyId={company.id}
        status={company.status}
        isFeatured={company.isFeatured}
        initial={{
          name: company.name,
          phone: company.phone,
          email: company.email,
          pib: company.pib ?? "",
        }}
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="bg-card rounded-xl border p-4 text-sm">
          <h2 className="mb-2 font-semibold">Podaci</h2>
          <dl className="grid grid-cols-[8rem_1fr] gap-y-1">
            <dt className="text-muted-foreground">Grad</dt>
            <dd>{company.city.name}</dd>
            <dt className="text-muted-foreground">Telefon</dt>
            <dd>{[company.phone, ...company.extraPhones].join(", ")}</dd>
            <dt className="text-muted-foreground">Email</dt>
            <dd>{company.email}</dd>
            <dt className="text-muted-foreground">PIB / MB</dt>
            <dd>
              {company.pib ?? "–"} / {company.mb ?? "–"}
            </dd>
            <dt className="text-muted-foreground">Registrovana</dt>
            <dd>{formatDate(company.createdAt)}</dd>
            <dt className="text-muted-foreground">Onboarding</dt>
            <dd>korak {company.onboardingStep} od 4</dd>
          </dl>
          <h3 className="mt-4 mb-1 font-semibold">Vlasnici</h3>
          <ul>
            {company.members.map((m) => (
              <li key={m.id}>
                {m.user.name} · {m.user.email} {m.user.emailVerified ? "" : "(email nije potvrđen)"}
              </li>
            ))}
          </ul>
        </section>

        <section className="bg-card rounded-xl border p-4 text-sm">
          <h2 className="mb-2 font-semibold">Usluge i gradovi</h2>
          <p>{company.services.map((s) => s.serviceType.name).join(", ") || "–"}</p>
          <p className="text-muted-foreground mt-2">
            {radiusLabel(company.serviceRadiusKm, company.city.name)}
            {company.baseAddress
              ? ` · baza: ${company.baseAddress}`
              : " · adresa baze nije upisana"}
            {company.otherServices ? ` · Ostalo: ${company.otherServices}` : ""}
          </p>
          <p className="mt-2">
            {company.cargoCapabilities.map(capabilityLabel).join(", ") ||
              "Bez posebnih sposobnosti"}
          </p>
          <h2 className="mt-4 mb-1 font-semibold">Opis</h2>
          <p className="text-muted-foreground whitespace-pre-line">{company.description ?? "–"}</p>
        </section>

        <section className="bg-card rounded-xl border p-4 text-sm">
          <h2 className="mb-2 font-semibold">Vozila ({company.vehicles.length})</h2>
          <p
            className={
              mismatches > 0
                ? "mb-2 rounded-md bg-red-50 p-2 text-red-900"
                : "text-muted-foreground mb-2"
            }
          >
            Klijenti su u oceni {mismatches} od {vehicleAnswered} puta rekli da nije došao kombi
            dodeljen poslu. Aktivnih vozača: {drivers}.
          </p>
          <ul className="grid gap-2">
            {company.vehicles.map((v) => (
              <li key={v.id}>
                <b>{v.name}</b> · {v.payloadKg} kg {v.plate ? `· ${v.plate}` : ""}{" "}
                {v.isActive ? "" : "(neaktivno)"}
                <div className="text-muted-foreground">
                  {v.documents
                    .map(
                      (d) =>
                        `${d.type === "OTHER" ? d.label : docLabel(d.type)} do ${formatDateOnly(d.expiresAt)}`,
                    )
                    .join(", ") || "bez dokumenata"}
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="bg-card rounded-xl border p-4 text-sm">
          <h2 className="mb-2 font-semibold">Cenovnik</h2>
          {company.priceList ? (
            <dl className="grid grid-cols-[1fr_auto] gap-y-1">
              <dt className="text-muted-foreground">Polazna / minimalna</dt>
              <dd>
                {formatRsd(company.priceList.baseCity)} / {formatRsd(company.priceList.minPrice)}
              </dd>
              <dt className="text-muted-foreground">Radnik po satu</dt>
              <dd>{formatRsd(company.priceList.workerPerHour)}</dd>
              <dt className="text-muted-foreground">Po km van grada</dt>
              <dd>{formatRsd(company.priceList.perKm)}</dd>
              <dt className="text-muted-foreground">Sprat / demontaža / vikend</dt>
              <dd>
                {formatRsd(company.priceList.perFloorNoLift)} /{" "}
                {formatRsd(company.priceList.assemblyFee)} / {company.priceList.weekendPct}%
              </dd>
            </dl>
          ) : (
            <p className="text-muted-foreground">Nema cenovnika.</p>
          )}
        </section>
      </div>
    </div>
  );
}
