import { ChevronRight } from "lucide-react";
import Link from "next/link";

import { JobProgressTimeline } from "@/components/jobs/job-progress";
import { Stars } from "@/components/reviews/stars";
import { Button } from "@/components/ui/button";
import { canReview } from "@/lib/client-history";
import { formatDate, formatDateOnly, formatRsd } from "@/lib/format";
import { reviewDeadline } from "@/lib/job-progress";
import { INCIDENT_LABELS } from "@/lib/reliability";
import { cn } from "@/lib/utils";
import type { ClientHistoryItem } from "@/server/queries/client-history";

const INCIDENT_STATUS = { OPEN: "u proveri", CONFIRMED: "potvrđeno", DISMISSED: "odbijeno" };

function statusOf(r: ClientHistoryItem): { text: string; tone: string } {
  const job = r.job;
  if (job?.status === "IN_PROGRESS") return { text: "U toku", tone: "bg-amber-100 text-amber-900" };
  if (job?.status === "DONE") return { text: "Završeno", tone: "bg-emerald-100 text-emerald-800" };
  if (job?.status === "CANCELLED")
    return { text: "Firma otkazala", tone: "bg-muted text-muted-foreground" };
  switch (r.status) {
    case "NEW":
      return { text: "Čeka ponude", tone: "bg-muted" };
    case "OFFERS":
      return { text: "Stigle su ponude", tone: "bg-brand-accent/15 text-brand" };
    case "ACCEPTED":
      return { text: "Zakazano", tone: "bg-emerald-100 text-emerald-800" };
    case "EXPIRED":
      return { text: "Istekao", tone: "bg-muted text-muted-foreground" };
    case "CANCELLED":
      return { text: "Otkazan", tone: "bg-muted text-muted-foreground" };
  }
}

function route(r: ClientHistoryItem) {
  const from = r.addresses.find((a) => a.kind === "PICKUP")?.address;
  const to = [...r.addresses].reverse().find((a) => a.kind === "DROPOFF")?.address;
  return [from, to].filter(Boolean).join(" → ");
}

/** Jedan upit/prevoz u nalogu klijenta: status, firma, cena, praćenje, ocena i prijave. */
export function RequestHistoryCard({ item, now }: { item: ClientHistoryItem; now: Date }) {
  const status = statusOf(item);
  const accepted = item.offers[0];
  const job = item.job;
  const company = job?.company ?? accepted?.company;
  const reviewable = canReview(item, now);
  const completed = job ? (job.completedAt ?? job.date) : null;
  const tracking = job && (job.status === "SCHEDULED" || job.status === "IN_PROGRESS");

  return (
    <li className="bg-card grid gap-3 rounded-xl border p-4 text-sm">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="font-semibold">
            {item.serviceType.name} · {item.city.name}
          </h3>
          <p className="text-muted-foreground">
            {formatDateOnly(job?.date ?? item.date)}
            {!job && !item.flexible && item.timeFrom ? ` u ${item.timeFrom}` : ""}
          </p>
        </div>
        <span
          className={cn(
            "shrink-0 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap",
            status.tone,
          )}
        >
          {status.text}
        </span>
      </div>

      {route(item) ? <p className="break-words">{route(item)}</p> : null}

      {company ? (
        <p>
          <Link href={`/f/${company.slug}`} className="font-medium hover:underline">
            {company.name}
          </Link>
          {accepted ? <> · {formatRsd(accepted.amount)}</> : null}
        </p>
      ) : item.status === "NEW" || item.status === "OFFERS" ? (
        <p className="text-muted-foreground">
          {item._count.offers
            ? `Ponuda: ${item._count.offers}. Izaberite firmu na stranici upita.`
            : "Firme pripremaju ponude."}
        </p>
      ) : null}

      {tracking ? <JobProgressTimeline job={job} /> : null}

      {job?.review ? (
        <div className="bg-muted/50 grid gap-1 rounded-lg p-3">
          <p className="flex items-center gap-2">
            <span className="font-medium">Vaša ocena</span> <Stars rating={job.review.rating} />
          </p>
          {job.review.comment ? <p>„{job.review.comment}“</p> : null}
          {job.review.damageReported ? (
            <p className="text-muted-foreground">Prijavili ste oštećenje.</p>
          ) : null}
          {job.review.reply ? (
            <p className="border-brand/40 border-l-2 pl-2">
              <span className="font-medium">Odgovor firme:</span> {job.review.reply}
            </p>
          ) : null}
        </div>
      ) : reviewable && job?.reviewToken && completed ? (
        <div className="flex flex-wrap items-center gap-2">
          <Button asChild size="sm">
            <Link href={`/ocena/${job.reviewToken}`}>Oceni</Link>
          </Button>
          <span className="text-muted-foreground">
            Rok za ocenu: {formatDate(reviewDeadline(completed))}
          </span>
        </div>
      ) : job?.status === "DONE" && job.reviewToken ? (
        <p className="text-muted-foreground">Rok za ocenu (30 dana) je istekao.</p>
      ) : null}

      {job?.incidents.length ? (
        <ul className="grid gap-1">
          {job.incidents.map((i) => (
            <li key={i.id} className="bg-muted/50 rounded-lg p-2">
              <span className="font-medium">{INCIDENT_LABELS[i.kind]}</span> –{" "}
              {INCIDENT_STATUS[i.status]}
              {i.reply ? <span className="block">Odgovor firme: {i.reply}</span> : null}
              {i.status === "OPEN" && i.objectionToken && i.kind.startsWith("CLIENT_") ? (
                <Link
                  href={`/prigovor/${i.objectionToken}`}
                  className="text-brand block font-medium underline"
                >
                  Pošaljite prigovor
                </Link>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}

      <Link
        href={`/upit/${item.publicToken}`}
        className="text-brand inline-flex w-fit items-center gap-0.5 font-medium"
      >
        Detalji upita <ChevronRight className="size-4" aria-hidden />
      </Link>
    </li>
  );
}
