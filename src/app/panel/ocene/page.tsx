import { Star } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { CompanyReviewActions } from "@/components/reviews/company-review-actions";
import { ReliabilityList, ReviewItem } from "@/components/reviews/reliability";
import { db } from "@/lib/db";
import { formatDateOnly } from "@/lib/format";
import { requireActiveCompany } from "@/lib/permissions";
import { INCIDENT_LABELS } from "@/lib/reliability";
import { cn } from "@/lib/utils";
import { reliabilityFor } from "@/server/services/reputation";

export const metadata: Metadata = { title: "Ocene" };

const DISPUTE_TEXT = {
  OPEN: "Osporeno, čeka odluku",
  REMOVED: "Uklonjeno posle provere",
  KEPT: "Ostaje posle provere",
} as const;

/** F12: ocene, prijave oštećenja i prijave „firma nije došla“, sa odgovorom i sporom. */
export default async function ReviewsPage({ searchParams }: PageProps<"/panel/ocene">) {
  const { company } = await requireActiveCompany("/panel/ocene");
  const { tab } = await searchParams;
  const incidentsTab = tab === "prijave";
  const companyId = company.companyId;

  const [info, reliability] = await Promise.all([
    db.company.findUniqueOrThrow({
      where: { id: companyId },
      select: { ratingAvg: true, ratingCount: true },
    }),
    reliabilityFor([companyId]),
  ]);

  return (
    <div className="grid gap-4">
      <h1 className="text-2xl font-semibold">Ocene i prijave</h1>
      <section className="bg-card grid gap-3 rounded-xl border p-4 sm:grid-cols-[auto_1fr]">
        <div className="flex items-center gap-2 pr-4">
          <Star className="size-8 fill-amber-400 text-amber-400" aria-hidden />
          <div>
            <p className="text-2xl font-bold">
              {info.ratingCount ? info.ratingAvg.toFixed(1).replace(".", ",") : "–"}
            </p>
            <p className="text-muted-foreground text-sm">{info.ratingCount} ocena</p>
          </div>
        </div>
        <div>
          <p className="mb-1 text-sm font-medium">
            Pouzdanost (poslednjih 12 meseci, vidi se javno)
          </p>
          <ReliabilityList reliability={reliability.get(companyId)!} />
        </div>
      </section>

      <nav className="flex gap-1 text-sm">
        <Link
          href="/panel/ocene"
          className={cn(
            "rounded-full border px-3 py-1",
            !incidentsTab && "border-brand bg-brand text-white",
          )}
        >
          Ocene
        </Link>
        <Link
          href="/panel/ocene?tab=prijave"
          className={cn(
            "rounded-full border px-3 py-1",
            incidentsTab && "border-brand bg-brand text-white",
          )}
        >
          Prijave i otkazivanja
        </Link>
      </nav>

      {incidentsTab ? <Incidents companyId={companyId} /> : <Reviews companyId={companyId} />}
    </div>
  );
}

async function Reviews({ companyId }: { companyId: string }) {
  const reviews = await db.review.findMany({
    where: { companyId },
    orderBy: { createdAt: "desc" },
    take: 200,
    include: {
      job: { select: { title: true, date: true } },
      disputes: {
        where: { openedBy: "COMPANY" },
        orderBy: { createdAt: "desc" },
        take: 1,
        select: { status: true, decisionNote: true },
      },
    },
  });
  if (!reviews.length) {
    return (
      <p className="bg-card text-muted-foreground rounded-xl border p-6 text-center text-sm">
        Još nema ocena. Klijent dobija link za ocenu kad posao preko Kombika označite kao završen.
      </p>
    );
  }
  return (
    <ul className="grid gap-3">
      {reviews.map((r) => {
        const dispute = r.disputes[0];
        return (
          <li
            key={r.id}
            className={cn("bg-card grid gap-2 rounded-xl border p-4", r.isHidden && "opacity-60")}
          >
            <p className="text-muted-foreground text-xs">
              {r.job.title} · {formatDateOnly(r.job.date)}
              {r.isHidden ? " · ne vidi se javno" : ""}
            </p>
            <ReviewItem review={r} />
            {r.damagePhotoKeys.length ? (
              <ul className="flex flex-wrap gap-2">
                {r.damagePhotoKeys.map((k) => (
                  <li key={k}>
                    <a href={`/api/evidence/${k}`} target="_blank" rel="noreferrer">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={`/api/evidence/${k}`}
                        alt="Slika oštećenja"
                        className="size-20 rounded-md object-cover"
                      />
                    </a>
                  </li>
                ))}
              </ul>
            ) : null}
            {dispute ? (
              <p className="text-sm">
                Provera: <b>{DISPUTE_TEXT[dispute.status]}</b>
                {dispute.decisionNote ? ` – ${dispute.decisionNote}` : ""}
              </p>
            ) : null}
            <CompanyReviewActions
              companyId={companyId}
              target={{ reviewId: r.id }}
              canReply={!r.reply}
              canDispute={!dispute && !r.isHidden}
            />
          </li>
        );
      })}
    </ul>
  );
}

async function Incidents({ companyId }: { companyId: string }) {
  const incidents = await db.incident.findMany({
    where: { companyId },
    orderBy: { createdAt: "desc" },
    take: 200,
    include: {
      job: { select: { title: true, date: true } },
      disputes: {
        orderBy: { createdAt: "desc" },
        take: 1,
        select: { status: true, openedBy: true, decisionNote: true },
      },
    },
  });
  if (!incidents.length) {
    return (
      <p className="bg-card text-muted-foreground rounded-xl border p-6 text-center text-sm">
        Nema prijava. Tako i treba.
      </p>
    );
  }
  return (
    <ul className="grid gap-3">
      {incidents.map((i) => {
        const byClient = i.kind === "COMPANY_NO_SHOW" || i.kind === "COMPANY_LATE_CANCEL";
        const dispute = i.disputes[0];
        return (
          <li
            key={i.id}
            className={cn(
              "bg-card grid gap-2 rounded-xl border p-4 text-sm",
              i.status === "DISMISSED" && "opacity-60",
            )}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold">{INCIDENT_LABELS[i.kind]}</span>
              <span className="text-muted-foreground text-xs">
                {i.job
                  ? `${i.job.title} · ${formatDateOnly(i.job.date)}`
                  : formatDateOnly(i.createdAt)}
              </span>
            </div>
            <p className="text-muted-foreground">
              {byClient ? "Prijavio klijent" : "Označila vaša firma pri otkazivanju posla"}
              {i.status === "DISMISSED" ? " · uklonjeno, ne računa se" : ""}
            </p>
            {i.description ? <p>„{i.description}“</p> : null}
            {i.reply ? (
              <p className="bg-muted rounded-md px-2 py-1">
                <span className="font-medium">Vaš odgovor: </span>
                {i.reply}
              </p>
            ) : null}
            {dispute ? (
              <p>
                {dispute.openedBy === "CLIENT"
                  ? "Klijent je uložio prigovor"
                  : "Tražili ste proveru"}
                : <b>{DISPUTE_TEXT[dispute.status]}</b>
                {dispute.decisionNote ? ` – ${dispute.decisionNote}` : ""}
              </p>
            ) : null}
            {byClient && i.status === "OPEN" ? (
              <CompanyReviewActions
                companyId={companyId}
                target={{ incidentId: i.id }}
                canReply={!i.reply}
                canDispute={!dispute}
              />
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}
