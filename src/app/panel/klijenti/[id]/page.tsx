import { ArrowLeft, Phone, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { JobStatusBadge } from "@/components/jobs/job-card";
import { CustomerNoteForm } from "@/components/jobs/customer-note-form";
import { Button } from "@/components/ui/button";
import { db } from "@/lib/db";
import { formatDateOnly, formatRsd } from "@/lib/format";
import type { JobStatusKey } from "@/lib/jobs";
import { requireActiveCompany } from "@/lib/permissions";

export const metadata: Metadata = { title: "Klijent" };

export default async function CustomerPage({ params }: PageProps<"/panel/klijenti/[id]">) {
  const { id } = await params;
  const { company } = await requireActiveCompany(`/panel/klijenti/${id}`);
  const customer = await db.customer.findFirst({
    where: { id, companyId: company.companyId },
    include: {
      jobs: {
        orderBy: { date: "desc" },
        select: {
          id: true,
          title: true,
          date: true,
          time: true,
          status: true,
          paidAmount: true,
          agreedAmount: true,
        },
      },
    },
  });
  if (!customer) notFound();
  const total = customer.jobs
    .filter((j) => j.status === "DONE")
    .reduce((s, j) => s + (j.paidAmount ?? 0), 0);

  return (
    <div className="grid max-w-2xl gap-4">
      <Link
        href="/panel/klijenti"
        className="text-muted-foreground flex items-center gap-1 text-sm"
      >
        <ArrowLeft className="size-4" aria-hidden /> Klijenti
      </Link>
      <section className="bg-card grid gap-1 rounded-xl border p-4 text-sm">
        <h1 className="text-xl font-semibold">{customer.name}</h1>
        {customer.phone ? (
          <a
            href={`tel:${customer.phone}`}
            className="text-brand inline-flex w-fit items-center gap-1 font-medium"
          >
            <Phone className="size-3.5" aria-hidden /> {customer.phone}
          </a>
        ) : null}
        {customer.email ? <p className="text-muted-foreground">{customer.email}</p> : null}
        <p className="text-muted-foreground">
          {customer.jobs.length} poslova · ukupno naplaćeno {formatRsd(total)}
        </p>
        <Button asChild size="sm" className="mt-2 w-fit">
          <Link href={`/panel/poslovi/novi?klijent=${customer.id}`}>
            <Plus /> Novi posao za klijenta
          </Link>
        </Button>
      </section>

      <CustomerNoteForm
        companyId={company.companyId}
        customerId={customer.id}
        initial={customer.note ?? ""}
      />

      <section className="grid gap-2">
        <h2 className="font-semibold">Poslovi</h2>
        <ul className="grid gap-2">
          {customer.jobs.map((j) => (
            <li key={j.id}>
              <Link
                href={`/panel/poslovi/${j.id}`}
                className="bg-card hover:border-brand flex items-center justify-between gap-2 rounded-xl border p-3 text-sm"
              >
                <span>
                  <span className="font-medium">{j.title}</span>
                  <span className="text-muted-foreground block">
                    {formatDateOnly(j.date)}
                    {j.time ? ` u ${j.time}` : ""}
                    {j.status === "DONE" && j.paidAmount !== null
                      ? ` · ${formatRsd(j.paidAmount)}`
                      : j.agreedAmount !== null
                        ? ` · ${formatRsd(j.agreedAmount)}`
                        : ""}
                  </span>
                </span>
                <JobStatusBadge status={j.status as JobStatusKey} />
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
