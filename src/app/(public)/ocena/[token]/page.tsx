import { CircleCheck } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ReviewForm } from "@/components/reviews/review-form";
import { Stars } from "@/components/reviews/stars";
import { db } from "@/lib/db";
import { formatDate, formatDateOnly } from "@/lib/format";
import { reviewDeadline, reviewOpen } from "@/lib/job-progress";

export const metadata: Metadata = {
  title: "Ocenite prevoz",
  robots: { index: false, follow: false },
};

/** K7: ocena posla preko linka iz emaila (jednom po poslu). */
export default async function ReviewPage({ params }: PageProps<"/ocena/[token]">) {
  const { token } = await params;
  const job = await db.job.findUnique({
    where: { reviewToken: token },
    select: {
      status: true,
      title: true,
      date: true,
      completedAt: true,
      company: { select: { name: true, slug: true } },
      customer: { select: { name: true } },
      vehicle: { select: { name: true, plate: true } },
      review: { select: { rating: true, comment: true, damageReported: true } },
    },
  });
  if (!job || job.status !== "DONE") notFound();
  const parts = (job.customer?.name ?? "").trim().split(/\s+/);
  const defaultName = parts.length > 1 ? `${parts[0]} ${parts[1][0]}.` : (parts[0] ?? "");
  const completed = job.completedAt ?? job.date;

  return (
    <div className="mx-auto grid max-w-xl gap-6 px-4 py-8">
      <div>
        <h1 className="text-2xl font-bold">Ocenite prevoz</h1>
        <p className="text-muted-foreground">
          {job.company.name} · {job.title} · {formatDateOnly(job.date)}
        </p>
      </div>
      {job.review ? (
        <div className="border-brand-accent/50 bg-brand-accent/10 grid gap-2 rounded-xl border p-4">
          <p className="flex items-center gap-2 font-semibold">
            <CircleCheck className="text-brand-accent size-5" aria-hidden /> Hvala na oceni!
          </p>
          <Stars rating={job.review.rating} />
          {job.review.comment ? <p className="text-sm">„{job.review.comment}“</p> : null}
          {job.review.damageReported ? (
            <p className="text-sm">
              Prijavili ste oštećenje. Firma može da odgovori, a ako se ne dogovorite, javite nam se
              preko stranice Kontakt.
            </p>
          ) : null}
          <a href={`/f/${job.company.slug}`} className="text-brand text-sm underline">
            Pogledaj profil firme
          </a>
        </div>
      ) : !reviewOpen(completed) ? (
        <div className="bg-muted grid gap-1 rounded-xl p-4 text-sm">
          <p className="font-semibold">Rok za ocenu je istekao</p>
          <p>
            Prevoz se može oceniti u roku od 30 dana od završetka (rok je bio{" "}
            {formatDate(reviewDeadline(completed))}).
          </p>
        </div>
      ) : (
        <ReviewForm
          token={token}
          defaultName={defaultName}
          vehicle={job.vehicle?.plate ? `${job.vehicle.name}, tablice ${job.vehicle.plate}` : null}
        />
      )}
    </div>
  );
}
