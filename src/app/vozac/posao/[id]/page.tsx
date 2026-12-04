import { ArrowLeft, FileDown } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { JobCard } from "@/components/jobs/job-card";
import { RequestDetails } from "@/components/requests/request-details";
import { Button } from "@/components/ui/button";
import { db } from "@/lib/db";
import { formatDateOnly } from "@/lib/format";
import { requireDriver } from "@/lib/permissions";
import { jobCardSelect, toJobCard } from "@/server/queries/jobs";

export const dynamic = "force-dynamic";

/** Vozač: detalji posla koji mu je dodeljen – šta se prevozi, adrese, kontakt, tovarni list. */
export default async function DriverJobPage({ params }: PageProps<"/vozac/posao/[id]">) {
  const d = await requireDriver();
  const { id } = await params;
  const job = await db.job.findFirst({
    where: { id, companyId: d.companyId, driverId: d.memberId },
    select: {
      ...jobCardSelect,
      description: true,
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
  const card = toJobCard(job);

  return (
    <>
      <Link href="/vozac" className="text-muted-foreground flex items-center gap-1 text-sm">
        <ArrowLeft className="size-4" aria-hidden /> Poslovi
      </Link>
      <h1 className="text-xl font-semibold">
        {job.title} · {formatDateOnly(job.date)}
      </h1>
      <JobCard job={card} companyId={d.companyId} driver />
      <Button asChild variant="outline" size="sm" className="w-fit">
        <a href={`/api/pdf/posao/${job.id}`} target="_blank" rel="noreferrer">
          <FileDown /> Tovarni list (PDF)
        </a>
      </Button>
      {job.description ? (
        <section className="bg-card grid gap-1 rounded-xl border p-4 text-sm">
          <h2 className="font-semibold">Šta se prevozi</h2>
          <p className="whitespace-pre-line">{job.description}</p>
        </section>
      ) : null}
      {job.request ? (
        <RequestDetails
          request={job.request}
          photoUrl={(photoId) => `/api/request-photo/firm/${photoId}`}
        />
      ) : null}
    </>
  );
}
