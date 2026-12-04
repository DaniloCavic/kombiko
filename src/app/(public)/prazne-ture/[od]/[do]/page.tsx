import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { TripsSearchPage } from "@/components/trips/trips-search-page";
import { db } from "@/lib/db";
import { openTrips } from "@/server/queries/public-trips";

export const dynamic = "force-dynamic";

async function cities(od: string, doSlug: string) {
  const [from, to] = await Promise.all([
    db.city.findUnique({ where: { slug: od } }),
    db.city.findUnique({ where: { slug: doSlug } }),
  ]);
  return from && to && from.isActive && to.isActive && from.id !== to.id ? { from, to } : null;
}

export async function generateMetadata({
  params,
}: PageProps<"/prazne-ture/[od]/[do]">): Promise<Metadata> {
  const { od, do: doSlug } = await params;
  const c = await cities(od, doSlug);
  if (!c) return {};
  return {
    title: `Prazne ture ${c.from.name} – ${c.to.name}`,
    description: `Kombi se vraća prazan na relaciji ${c.from.name} – ${c.to.name}: prevoz stvari i selidbe po nižoj ceni.`,
    alternates: { canonical: `/prazne-ture/${od}/${doSlug}` },
  };
}

/** K8 SEO: prazne ture po relaciji (gradovi iz šifarnika). */
export default async function TripsRoutePage({ params }: PageProps<"/prazne-ture/[od]/[do]">) {
  const { od, do: doSlug } = await params;
  const c = await cities(od, doSlug);
  if (!c) notFound();
  const trips = await openTrips({
    from: { lat: c.from.lat, lng: c.from.lng },
    to: { lat: c.to.lat, lng: c.to.lng },
  });
  return (
    <TripsSearchPage
      title={`Prazne ture ${c.from.name} – ${c.to.name}`}
      intro={`Kombiji koji se vraćaju iz mesta ${c.from.name} prema mestu ${c.to.name}. Prevoz po ceni ture, upit ide direktno firmi.`}
      trips={trips}
      values={{ od: c.from.name, do: c.to.name, datum: "" }}
    />
  );
}
