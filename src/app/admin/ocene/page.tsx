import type { Metadata } from "next";
import Link from "next/link";

import {
  DisputeDecision,
  ReviewVisibility,
  UnblockPhone,
} from "@/components/admin/reputation-actions";
import { ReviewItem } from "@/components/reviews/reliability";
import { db } from "@/lib/db";
import { formatDate, formatDateOnly, plural } from "@/lib/format";
import { requireAdmin } from "@/lib/permissions";
import { disputeReasonLabel, INCIDENT_LABELS } from "@/lib/reliability";
import { cn } from "@/lib/utils";
import { blockedPhones } from "@/server/services/reputation";

export const metadata: Metadata = { title: "Ocene i sporovi", robots: { index: false } };

const TABS = { sporovi: "Sporovi", ocene: "Ocene", brojevi: "Blokirani brojevi" } as const;
type TabKey = keyof typeof TABS;

function evidenceUrl(key: string) {
  return `/api/evidence/${key.split("/").map(encodeURIComponent).join("/")}`;
}

function Photos({ keys, label }: { keys: string[]; label: string }) {
  if (keys.length === 0) return null;
  return (
    <div className="grid gap-1">
      <p className="text-muted-foreground text-xs">{label}</p>
      <div className="flex flex-wrap gap-2">
        {keys.map((k) => (
          <a key={k} href={evidenceUrl(k)} target="_blank" rel="noreferrer">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={evidenceUrl(k)} alt="" className="size-20 rounded-md border object-cover" />
          </a>
        ))}
      </div>
    </div>
  );
}

/** A4: sporovi oko ocena i prijava, ručno sakrivanje ocena, skidanje blokade broja. */
export default async function AdminReviewsPage({ searchParams }: PageProps<"/admin/ocene">) {
  await requireAdmin();
  const { tab: tabParam } = await searchParams;
  const tab: TabKey =
    typeof tabParam === "string" && tabParam in TABS ? (tabParam as TabKey) : "sporovi";

  const [openCount, phones] = await Promise.all([
    db.dispute.count({ where: { status: "OPEN" } }),
    blockedPhones(),
  ]);
  const counts: Record<TabKey, number | null> = {
    sporovi: openCount,
    ocene: null,
    brojevi: phones.length,
  };

  return (
    <div className="grid gap-6">
      <h1 className="text-2xl font-semibold">Ocene i sporovi</h1>
      <nav className="flex gap-2 overflow-x-auto pb-1" aria-label="Pregled">
        {(Object.keys(TABS) as TabKey[]).map((key) => (
          <Link
            key={key}
            href={`/admin/ocene?tab=${key}`}
            className={cn(
              "shrink-0 rounded-full border px-3 py-1.5 text-sm",
              key === tab ? "border-brand bg-brand text-white" : "bg-card hover:border-brand",
            )}
          >
            {TABS[key]}
            {counts[key] !== null ? <span className="opacity-70"> ({counts[key]})</span> : null}
          </Link>
        ))}
      </nav>
      {tab === "sporovi" ? (
        <Disputes />
      ) : tab === "ocene" ? (
        <Reviews />
      ) : (
        <Phones phones={phones} />
      )}
    </div>
  );
}

async function Disputes() {
  const disputes = await db.dispute.findMany({
    where: { status: "OPEN" },
    orderBy: { createdAt: "asc" },
    take: 100,
    select: {
      id: true,
      openedBy: true,
      reason: true,
      explanation: true,
      evidenceKeys: true,
      createdAt: true,
      company: { select: { id: true, name: true } },
      review: {
        select: {
          id: true,
          rating: true,
          comment: true,
          authorName: true,
          reply: true,
          damageReported: true,
          damageDescription: true,
          damagePhotoKeys: true,
          isReported: true,
          createdAt: true,
          job: { select: { date: true, title: true } },
        },
      },
      incident: {
        select: {
          kind: true,
          description: true,
          reply: true,
          createdAt: true,
          job: { select: { date: true, title: true, cancelNote: true } },
        },
      },
    },
  });
  if (disputes.length === 0)
    return <p className="text-muted-foreground">Nema otvorenih sporova.</p>;

  return (
    <ul className="grid gap-3">
      {disputes.map((d) => {
        const job = d.review?.job ?? d.incident?.job ?? null;
        return (
          <li key={d.id} className="bg-card grid gap-3 rounded-xl border p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <Link href={`/admin/firme/${d.company.id}`} className="font-semibold hover:underline">
                {d.company.name}
              </Link>
              <span className="text-muted-foreground">Otvoreno {formatDate(d.createdAt)}</span>
            </div>
            {job ? (
              <p className="text-muted-foreground text-sm">
                Posao: {job.title} · {formatDateOnly(job.date)}
              </p>
            ) : null}

            <div className="bg-muted/50 grid gap-2 rounded-lg p-3">
              <p className="text-xs font-medium uppercase">
                {d.review ? "Ocena klijenta" : "Prijava"}
              </p>
              {d.review ? (
                <>
                  <ReviewItem review={d.review} />
                  <Photos keys={d.review.damagePhotoKeys} label="Slike oštećenja (klijent)" />
                </>
              ) : d.incident ? (
                <div className="grid gap-1 text-sm">
                  <p className="font-medium">{INCIDENT_LABELS[d.incident.kind]}</p>
                  {d.incident.description ? <p>{d.incident.description}</p> : null}
                  {d.incident.job?.cancelNote &&
                  d.incident.job.cancelNote !== d.incident.description ? (
                    <p className="text-muted-foreground">
                      Napomena firme: {d.incident.job.cancelNote}
                    </p>
                  ) : null}
                  {d.incident.reply ? (
                    <p className="text-muted-foreground">Odgovor firme: {d.incident.reply}</p>
                  ) : null}
                </div>
              ) : null}
            </div>

            <div className="grid gap-2">
              <p className="text-xs font-medium uppercase">
                Osporava: {d.openedBy === "COMPANY" ? "firma" : "klijent"}
              </p>
              <p className="text-sm">
                <b>{disputeReasonLabel(d.reason)}.</b> {d.explanation}
              </p>
              <Photos keys={d.evidenceKeys} label="Dokazi (vidi samo admin)" />
            </div>
            <DisputeDecision disputeId={d.id} isReview={!!d.review} />
          </li>
        );
      })}
    </ul>
  );
}

async function Reviews() {
  const reviews = await db.review.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    select: {
      id: true,
      rating: true,
      comment: true,
      authorName: true,
      reply: true,
      damageReported: true,
      damageDescription: true,
      isReported: true,
      isHidden: true,
      createdAt: true,
      company: { select: { id: true, name: true } },
    },
  });
  if (reviews.length === 0) return <p className="text-muted-foreground">Još nema ocena.</p>;
  return (
    <ul className="grid gap-2">
      {reviews.map((r) => (
        <li
          key={r.id}
          className={cn("bg-card grid gap-2 rounded-xl border p-3", r.isHidden && "opacity-60")}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <Link href={`/admin/firme/${r.company.id}`} className="font-semibold hover:underline">
              {r.company.name}
            </Link>
            <div className="flex items-center gap-2">
              {r.isHidden ? (
                <span className="bg-muted rounded-full px-2 py-0.5 text-xs">Sakrivena</span>
              ) : null}
              <ReviewVisibility reviewId={r.id} hidden={r.isHidden} />
            </div>
          </div>
          <ReviewItem review={r} />
        </li>
      ))}
    </ul>
  );
}

function Phones({ phones }: { phones: { phone: string; count: number; lastAt: Date }[] }) {
  if (phones.length === 0) return <p className="text-muted-foreground">Nema blokiranih brojeva.</p>;
  return (
    <div className="grid gap-3">
      <p className="text-muted-foreground text-sm">
        Broj se blokira posle više slučajeva „klijent nije bio“ ili „otkazao u poslednji čas“. Posle
        skidanja blokade računaju se samo novi slučajevi.
      </p>
      <ul className="grid gap-2">
        {phones.map((p) => (
          <li
            key={p.phone}
            className="bg-card flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3"
          >
            <span className="text-sm">
              <b>{p.phone}</b>{" "}
              <span className="text-muted-foreground">
                · {p.count} {plural(p.count, ["slučaj", "slučaja", "slučajeva"])}, poslednji{" "}
                {formatDateOnly(p.lastAt)}
              </span>
            </span>
            <UnblockPhone phone={p.phone} />
          </li>
        ))}
      </ul>
    </div>
  );
}
