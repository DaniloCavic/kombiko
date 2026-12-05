import type { Metadata } from "next";

import { PriceListForm } from "@/components/company/price-list-form";
import { DEFAULT_PRICE_LIST } from "@/lib/pricing";
import { requireActiveCompany } from "@/lib/permissions";
import { getCompanyForPanel, priceListInitial } from "@/server/queries/company";

export const metadata: Metadata = { title: "Cenovnik" };

export default async function PriceListPage() {
  const { company: active } = await requireActiveCompany("/panel/cenovnik");
  const company = await getCompanyForPanel(active.companyId);
  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-2xl font-semibold">Cenovnik</h1>
        <p className="text-muted-foreground text-sm">
          Po ovim cenama klijent odmah vidi okvirnu cenu. Tačnu cenu uvek dajete Vi, u ponudi.
        </p>
      </div>
      <div className="bg-card rounded-xl border p-4 sm:p-6">
        <PriceListForm
          companyId={company.id}
          initial={priceListInitial(company) ?? DEFAULT_PRICE_LIST}
        />
      </div>
    </div>
  );
}
