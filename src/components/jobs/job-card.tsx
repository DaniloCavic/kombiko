import { Navigation, Phone, Truck, UserRound } from "lucide-react";
import Link from "next/link";

import { formatRsd } from "@/lib/format";
import {
  ADDRESS_KIND_LABELS,
  cancelReasonLabel,
  type JobAddress,
  JOB_STATUS_LABELS,
  type JobStatusKey,
  navigationUrl,
} from "@/lib/jobs";
import { cn } from "@/lib/utils";

import { JobStatusActions } from "./job-status-actions";

export type JobCardData = {
  id: string;
  title: string;
  time: string | null;
  status: JobStatusKey;
  agreedAmount: number | null;
  paidAmount: number | null;
  cancelReason: string | null;
  note: string | null;
  addresses: JobAddress[];
  customer: { name: string; phone: string | null } | null;
  vehicle: { name: string; plate?: string | null } | null;
  driverName?: string | null;
  /** Sledeći korak praćenja koji vozač označava (Sprint 8). */
  nextStep?: "arrived" | "loaded" | null;
};

export const STATUS_TONE: Record<JobStatusKey, string> = {
  SCHEDULED: "bg-brand-accent/15 text-brand",
  IN_PROGRESS: "bg-amber-100 text-amber-900",
  DONE: "bg-emerald-100 text-emerald-800",
  CANCELLED: "bg-muted text-muted-foreground",
};

export function JobStatusBadge({ status }: { status: JobStatusKey }) {
  return (
    <span
      className={cn(
        "rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap",
        STATUS_TONE[status],
      )}
    >
      {JOB_STATUS_LABELS[status]}
    </span>
  );
}

/** Kartica posla u planu dana: sve što vozaču treba na terenu, uz dugmad za status. */
export function JobCard({
  job,
  companyId,
  index,
  next = false,
  withActions = true,
  driver = false,
}: {
  job: JobCardData;
  companyId: string;
  index?: number;
  /** Prvi nezavršen posao u danu – vozač odmah vidi šta je sledeće. */
  next?: boolean;
  withActions?: boolean;
  /** Vozačev ekran (/vozac): link na vozačev detalj i vozačeve akcije. */
  driver?: boolean;
}) {
  const done = job.status === "DONE" || job.status === "CANCELLED";
  return (
    <article
      className={cn(
        "bg-card grid gap-2 rounded-xl border p-4 text-sm",
        job.status === "IN_PROGRESS" && "border-amber-400",
        next && job.status === "SCHEDULED" && "border-brand ring-brand/20 ring-2",
        done && "opacity-70",
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <Link
          href={driver ? `/vozac/posao/${job.id}` : `/panel/poslovi/${job.id}`}
          className="min-w-0 font-semibold hover:underline"
        >
          {index !== undefined ? (
            <span className="text-muted-foreground mr-1">{index + 1}.</span>
          ) : null}
          {job.time ?? "Bez vremena"} · {job.title}
        </Link>
        {next && job.status === "SCHEDULED" ? (
          <span className="bg-brand rounded-full px-2 py-0.5 text-xs font-medium text-white">
            Sledeće
          </span>
        ) : (
          <JobStatusBadge status={job.status} />
        )}
      </div>

      {job.addresses.length ? (
        <ol className="grid gap-1.5">
          {job.addresses.map((a, i) => (
            <li key={i} className="flex items-start justify-between gap-2">
              <span>
                <span className="text-muted-foreground">{ADDRESS_KIND_LABELS[a.kind]}:</span>{" "}
                {a.address}
              </span>
              {!done ? (
                <a
                  href={navigationUrl(a.address)}
                  target="_blank"
                  rel="noreferrer"
                  className="text-brand inline-flex shrink-0 items-center gap-1 rounded-md border px-2 py-1 text-xs font-medium"
                >
                  <Navigation className="size-3.5" aria-hidden /> Vodi me
                </a>
              ) : null}
            </li>
          ))}
        </ol>
      ) : null}

      <div className="text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1">
        {job.customer ? (
          <span>
            {job.customer.name}
            {job.customer.phone ? (
              <a
                href={`tel:${job.customer.phone}`}
                className="text-brand ml-1 inline-flex items-center gap-1 font-medium"
              >
                <Phone className="size-3.5" aria-hidden />
                {job.customer.phone}
              </a>
            ) : null}
          </span>
        ) : null}
        {job.vehicle ? (
          <span className="inline-flex items-center gap-1">
            <Truck className="size-3.5" aria-hidden /> {job.vehicle.name}
            {job.vehicle.plate ? ` · ${job.vehicle.plate}` : ""}
          </span>
        ) : null}
        {job.driverName ? (
          <span className="inline-flex items-center gap-1">
            <UserRound className="size-3.5" aria-hidden /> {job.driverName}
          </span>
        ) : null}
        {job.status === "DONE" && job.paidAmount !== null ? (
          <span>Naplaćeno {formatRsd(job.paidAmount)}</span>
        ) : job.agreedAmount !== null ? (
          <span>
            {driver ? "Naplatiti " : ""}
            {formatRsd(job.agreedAmount)}
          </span>
        ) : null}
        {job.status === "CANCELLED" ? <span>{cancelReasonLabel(job.cancelReason)}</span> : null}
      </div>
      {job.note && !done ? (
        <p className="bg-muted rounded-md px-2 py-1">Napomena: {job.note}</p>
      ) : null}

      {withActions && !done ? (
        <JobStatusActions
          companyId={companyId}
          jobId={job.id}
          status={job.status}
          agreedAmount={job.agreedAmount}
          nextStep={job.nextStep ?? null}
          driver={driver}
        />
      ) : null}
    </article>
  );
}
