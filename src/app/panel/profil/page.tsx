import { ExternalLink } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { BasicsForm } from "@/components/company/basics-form";
import { ContactForm } from "@/components/company/contact-form";
import { GalleryForm } from "@/components/company/gallery-form";
import { ServicesForm } from "@/components/company/services-form";
import { ShareProfile } from "@/components/company/share-profile";
import { FormSection } from "@/components/forms/controls";
import { appUrl } from "@/lib/env";
import { requireActiveCompany } from "@/lib/permissions";
import { hasFeature } from "@/lib/plans";
import {
  basicsInitial,
  getCatalog,
  getCompanyForPanel,
  servicesInitial,
  suggestedCapabilities,
} from "@/server/queries/company";

export const metadata: Metadata = { title: "Profil firme" };

export default async function ProfilePage() {
  const { company: active } = await requireActiveCompany("/panel/profil");
  const [company, catalog] = await Promise.all([
    getCompanyForPanel(active.companyId),
    getCatalog(),
  ]);
  const galleryLimit = hasFeature(company.subscription, "gallery_30") ? 30 : 10;
  const profileUrl = `${appUrl()}/f/${company.slug}`;

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Profil firme</h1>
          <p className="text-muted-foreground text-sm">
            Ovo klijenti vide na vašoj javnoj stranici.
          </p>
        </div>
        <Link
          href={`/f/${company.slug}`}
          target="_blank"
          rel="noreferrer"
          className="text-brand inline-flex items-center gap-1 text-sm underline"
        >
          Javni profil <ExternalLink className="size-4" aria-hidden />
        </Link>
      </div>

      <FormSection title="Podeli profil" description="Pošaljite link klijentima ili ga objavite.">
        <ShareProfile url={profileUrl} companyName={company.name} />
      </FormSection>

      <FormSection title="Logo, opis i radno vreme">
        <BasicsForm companyId={company.id} initial={basicsInitial(company)} />
      </FormSection>

      <FormSection title="Usluge, oblast rada i šta prevozimo">
        <ServicesForm
          companyId={company.id}
          services={catalog.services}
          baseCityName={company.city.name}
          suggested={suggestedCapabilities(company)}
          initial={servicesInitial(company)}
        />
      </FormSection>

      <FormSection title="Galerija" description="Slike sa poslova, ekipa, kombiji.">
        <GalleryForm companyId={company.id} initial={company.gallery} limit={galleryLimit} />
      </FormSection>

      <FormSection title="Kontakt i podaci firme">
        <ContactForm
          companyId={company.id}
          cities={catalog.cities}
          initial={{
            name: company.name,
            phone: company.phone,
            extraPhones: company.extraPhones,
            email: company.email,
            cityId: company.cityId,
            pib: company.pib ?? "",
            mb: company.mb ?? "",
          }}
        />
      </FormSection>
    </div>
  );
}
