import type { Metadata } from "next";

import { OnboardingWizard } from "@/components/company/onboarding-wizard";
import { DEFAULT_PRICE_LIST } from "@/lib/pricing";
import { requireActiveCompany } from "@/lib/permissions";
import {
  basicsInitial,
  getCatalog,
  getCompanyForPanel,
  priceListInitial,
  servicesInitial,
  suggestedCapabilities,
} from "@/server/queries/company";

export const metadata: Metadata = { title: "Podešavanje profila" };

export default async function OnboardingPage({ searchParams }: PageProps<"/panel/onboarding">) {
  const { company: active } = await requireActiveCompany("/panel/onboarding");
  const [company, catalog, { korak }] = await Promise.all([
    getCompanyForPanel(active.companyId),
    getCatalog(),
    searchParams,
  ]);
  const requested = Number(korak);
  const maxStep = Math.min(4, company.onboardingStep + 1);
  const step =
    Number.isInteger(requested) && requested >= 1 && requested <= maxStep ? requested : maxStep;

  return (
    <OnboardingWizard
      companyId={company.id}
      step={step}
      completed={company.onboardingStep}
      hasVehicle={company.vehicles.length > 0}
      companyName={company.name}
      cityCenter={{ lat: company.city.lat, lng: company.city.lng }}
      catalog={catalog}
      basics={basicsInitial(company)}
      services={servicesInitial(company)}
      suggested={suggestedCapabilities(company)}
      priceList={priceListInitial(company) ?? DEFAULT_PRICE_LIST}
    />
  );
}
