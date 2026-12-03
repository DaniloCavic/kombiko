import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CompanyListing } from "@/components/public/company-listing";
import { parseFilters } from "@/lib/listing";
import { getCityBySlug, getServices } from "@/server/queries/catalog";

type Props = PageProps<"/prevoz/[grad]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const city = await getCityBySlug((await params).grad);
  if (!city) return { title: "Grad nije pronađen" };
  return {
    title: `Kombi prevoz ${city.name} – selidbe, nameštaj, bela tehnika`,
    description: `Kombi prevoz i selidbe u gradu ${city.name}: uporedite firme, ocene i cene i pošaljite jedan upit za više ponuda.`,
    alternates: { canonical: `/prevoz/${city.slug}` },
  };
}

export default async function CityPage({ params, searchParams }: Props) {
  const city = await getCityBySlug((await params).grad);
  if (!city) notFound();
  return (
    <CompanyListing
      city={city}
      service={null}
      services={await getServices()}
      filters={parseFilters(await searchParams)}
    />
  );
}
