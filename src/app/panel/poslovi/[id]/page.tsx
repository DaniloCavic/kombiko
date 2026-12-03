import { ArrowLeft, FileDown, Phone } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { JobCard, JobStatusBadge } from "@/components/jobs/job-card";
import { JobPlanForm } from "@/components/jobs/job-plan-form";
import { RequestDetails } from "@/components/requests/request-details";
import { Button } from "@/components/ui/button";
import { db } from "@/lib/db";
import { formatDate, formatDateOnly, formatRsd, toDateInputValue } from "@/lib/format";
import { canDo, cancelReasonLabel, type JobStatusKey, paymentMethodLabel } from "@/lib/jobs";
import { requireActiveCompany } from "@/lib/permissions";
import { jobCardSelect, toJobCard } from "@/server/queries/jobs";

export const metadata: Metadata = { title: "Posao" };

/** F7: detalji posla – plan, status, tovarni list (PDF). Samo za članove firme. */
export default async function JobPage({ params }: PageProps<"/panel/poslovi/[id]">) {
  const { id } = await params;
  const { company } = await requireActiveCompany(`/panel/poslovi/${id}`);
  const job = await db.job.findFirst({
    where: { id, companyId: company.companyId },
    select: {
      ...jobCardSelect,
      requestId: true,
      description: true,
      paymentMethod: true,
      completedAt: true,
      startedAt: true,
      cancelNote: true,
      cancelledAt: true,
      customer: { select: { id: true, name: true, phone: true, email: true } },
      request: {
        select: {
          items: true,
          description: true,
          valuablesNote: true,
          workers: true,
          needsAssembly: true,
          needsPacking: true,
          note: true,
          distanceKm: true,
          distanceIsEstimate: true,
          addresses: { orderBy: { position: "asc" } },
          photos: { orderBy: { position: "asc" }, select: { id: true, note: true } },
        },
      },
    },
  });
  if (!job) notFound();
  const vehicles = await db.vehicle.findMany({
    where: { companyId: company.companyId, OR: [{ isActive: true }, { id: job.vehicleId ?? "" }] },
    orderBy: { createdAt: "asc" },
    select: { id: true, name: true },
  });
  const status = job.status as JobStatusKey;
  const card = toJobCard(job);

  return (
    <div className="grid max-w-2xl gap-4">
      <Link
        href={`/panel/kalendar?dan=${toDateInputValue(job.date)}`}
        className="text-muted-foreground flex items-center gap-1 text-sm"
      >
        <ArrowLeft className="size-4" aria-hidden /> Kalendar
      </Link>

      <section className="bg-card grid gap-2 rounded-xl border p-4">
        <div className="flex items-start justify-between gap-2">
          <h1 className="text-xl font-semibold">{job.title}</h1>
          <JobStatusBadge status={status} />
        </div>
        <p className="text-sm">
          {formatDateOnly(job.date)}
          {job.time ? ` u ${job.time}` : " (vreme nije određeno)"}
          {job.requestId ? " · posao preko Kombika" : ""}
        </p>
        {job.customer ? (
          <p className="text-sm">
            <Link
              href={`/panel/klijenti/${job.customer.id}`}
              className="font-medium hover:underline"
            >
              {job.customer.name}
            </Link>
            {job.customer.phone ? (
              <a
                href={`tel:${job.customer.phone}`}
                className="text-brand ml-2 inline-flex items-center gap-1 font-medium"
              >
                <Phone className="size-3.5" aria-hidden />
                {job.customer.phone}
              </a>
            ) : null}
            {job.customer.email ? (
              <span className="text-muted-foreground"> · {job.customer.email}</span>
            ) : null}
          </p>
        ) : null}
        {status === "DONE" ? (
          <p className="text-sm">
            Završen {job.completedAt ? formatDate(job.completedAt) : ""} · naplaćeno{" "}
            <b>{formatRsd(job.paidAmount ?? 0)}</b> ({paymentMethodLabel(job.paymentMethod)})
          </p>
        ) : null}
        {status === "CANCELLED" ? (
          <p className="text-sm">
            Otkazan {job.cancelledAt ? formatDate(job.cancelledAt) : ""}:{" "}
            {cancelReasonLabel(job.cancelReason)}
            {job.cancelNote ? ` – „${job.cancelNote}“` : ""}
          </p>
        ) : null}
        <Button asChild variant="outline" size="sm" className="w-fit">
          <a href={`/api/pdf/posao/${job.id}`} target="_blank" rel="noreferrer">
            <FileDown /> Tovarni list (PDF)
          </a>
        </Button>
      </section>

      <JobCard job={card} companyId={company.companyId} />

      {job.description ? (
        <section className="bg-card grid gap-1 rounded-xl border p-4 text-sm">
          <h2 className="font-semibold">Detalji</h2>
          <p className="whitespace-pre-line">{job.description}</p>
        </section>
      ) : null}
      {job.request ? (
        <RequestDetails
          request={job.request}
          photoUrl={(photoId) => `/api/request-photo/firm/${photoId}`}
        />
      ) : null}

      {canDo(status, "edit") ? (
        <JobPlanForm
          companyId={company.companyId}
          jobId={job.id}
          vehicles={vehicles}
          initial={{
            date: toDateInputValue(job.date),
            time: job.time ?? "",
            vehicleId: job.vehicleId ?? "",
            agreedAmount: (job.agreedAmount ?? "") as number,
            note: job.note ?? "",
          }}
        />
      ) : null}
    </div>
  );
}
