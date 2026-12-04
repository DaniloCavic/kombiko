import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CitySearchPage } from "@/components/search/city-search-page";
import { getCityBySlug, getServiceBySlug, getServices } from "@/server/queries/catalog";

type Props = PageProps<"/prevoz/[grad]/[usluga]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { grad, usluga } = await params;
  const [city, service] = await Promise.all([getCityBySlug(grad), getServiceBySlug(usluga)]);
  if (!city || !service) return { title: "Stranica nije pronađena" };
  return {
    title: `${service.name} ${city.name} – kombi prevoz`,
    description: `${service.name} u gradu ${city.name}: firme sa kombijem, ocene i cene. Pošaljite upit i dobijte ponude emailom.`,
    alternates: { canonical: `/prevoz/${city.slug}/${service.slug}` },
  };
}

export default async function CityServicePage({ params, searchParams }: Props) {
  const { grad, usluga } = await params;
  const [city, service] = await Promise.all([getCityBySlug(grad), getServiceBySlug(usluga)]);
  if (!city || !service) notFound();
  return (
    <CitySearchPage
      city={city}
      service={service}
      services={await getServices()}
      searchParams={await searchParams}
    />
  );
}
