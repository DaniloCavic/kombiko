import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { ManualJobForm } from "@/components/jobs/manual-job-form";
import { db } from "@/lib/db";
import { todayInBelgrade } from "@/lib/format";
import { requireActiveCompany } from "@/lib/permissions";

export const metadata: Metadata = { title: "Novi posao" };

export default async function NewJobPage({ searchParams }: PageProps<"/panel/poslovi/novi">) {
  const { company } = await requireActiveCompany("/panel/poslovi/novi");
  const { datum, klijent } = await searchParams;
  const [customers, vehicles] = await Promise.all([
    db.customer.findMany({
      where: { companyId: company.companyId },
      orderBy: { name: "asc" },
      select: { id: true, name: true, phone: true },
    }),
    db.vehicle.findMany({
      where: { companyId: company.companyId, isActive: true },
      orderBy: { createdAt: "asc" },
      select: { id: true, name: true },
    }),
  ]);
  const date =
    typeof datum === "string" && /^\d{4}-\d{2}-\d{2}$/.test(datum) ? datum : todayInBelgrade();
  const customerId =
    typeof klijent === "string" && customers.some((c) => c.id === klijent) ? klijent : undefined;

  return (
    <div className="grid max-w-2xl gap-4">
      <Link href="/panel/poslovi" className="text-muted-foreground flex items-center gap-1 text-sm">
        <ArrowLeft className="size-4" aria-hidden /> Poslovi
      </Link>
      <h1 className="text-2xl font-semibold">Novi posao</h1>
      <p className="text-muted-foreground text-sm">
        Za poslove dogovorene telefonom. Posao se pojavljuje u kalendaru i planu dana.
      </p>
      <ManualJobForm
        companyId={company.companyId}
        customers={customers}
        vehicles={vehicles}
        date={date}
        customerId={customerId}
      />
    </div>
  );
}
