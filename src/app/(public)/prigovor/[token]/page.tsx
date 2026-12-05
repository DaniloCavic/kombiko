import { CircleCheck } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ObjectionForm } from "@/components/reviews/objection-form";
import { db } from "@/lib/db";
import { formatDateOnly } from "@/lib/format";
import { INCIDENT_LABELS } from "@/lib/reliability";

export const metadata: Metadata = { title: "Prigovor", robots: { index: false, follow: false } };

/** F7/A4: prigovor klijenta na prijavu firme (link iz emaila). */
export default async function ObjectionPage({ params }: PageProps<"/prigovor/[token]">) {
  const { token } = await params;
  const incident = await db.incident.findUnique({
    where: { objectionToken: token },
    select: {
      kind: true,
      status: true,
      description: true,
      createdAt: true,
      company: { select: { name: true } },
      job: { select: { date: true, time: true, title: true } },
      disputes: { where: { openedBy: "CLIENT" }, select: { status: true, decisionNote: true } },
    },
  });
  if (!incident) notFound();
  const dispute = incident.disputes[0];

  return (
    <div className="mx-auto grid max-w-xl gap-6 px-4 py-8">
      <div>
        <h1 className="text-2xl font-bold">Prigovor na prijavu firme</h1>
        <p className="text-muted-foreground">
          {incident.company.name}
          {incident.job ? ` · ${incident.job.title} · ${formatDateOnly(incident.job.date)}` : ""}
        </p>
      </div>
      <section className="bg-card grid gap-1 rounded-xl border p-4 text-sm">
        <p>
          Firma je označila: <b>{INCIDENT_LABELS[incident.kind]}</b>
        </p>
        {incident.description ? (
          <p className="text-muted-foreground">„{incident.description}“</p>
        ) : null}
        <p className="text-muted-foreground">
          Ovakvi slučajevi se vide javno (bez Vašeg imena), a posle dva slučaja broj telefona
          privremeno ne može da šalje upite.
        </p>
      </section>
      {dispute ? (
        <div className="border-brand-accent/50 bg-brand-accent/10 grid gap-1 rounded-xl border p-4 text-sm">
          <p className="flex items-center gap-2 font-semibold">
            <CircleCheck className="text-brand-accent size-5" aria-hidden />
            {dispute.status === "OPEN"
              ? "Prigovor je poslat"
              : dispute.status === "REMOVED"
                ? "Prigovor je prihvaćen – prijava je obrisana"
                : "Prigovor je odbijen – prijava ostaje"}
          </p>
          {dispute.status === "OPEN" ? (
            <p>Proverićemo obe strane i javiti Vam odluku emailom.</p>
          ) : null}
          {dispute.decisionNote ? <p>Obrazloženje: {dispute.decisionNote}</p> : null}
        </div>
      ) : incident.status !== "OPEN" ? (
        <p className="bg-muted rounded-xl p-4 text-sm">O ovom slučaju je već odlučeno.</p>
      ) : (
        <ObjectionForm token={token} />
      )}
    </div>
  );
}
