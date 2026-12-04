import type { Metadata } from "next";

import { TripsSearchPage } from "@/components/trips/trips-search-page";
import { openTrips } from "@/server/queries/public-trips";
import { resolvePlaceText } from "@/server/queries/search";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Prazne ture – jeftiniji prevoz kombijem",
  description:
    "Kombiji koji se vraćaju prazni: Novi Sad, Beograd, Niš i druge relacije. Prevoz po nižoj ceni, upit direktno firmi.",
  alternates: { canonical: "/prazne-ture" },
};

const str = (v: string | string[] | undefined) => (typeof v === "string" ? v.slice(0, 120) : "");

/** K8: prazne povratne ture, pretraga po relaciji i datumu. */
export default async function ReturnTripsPage({ searchParams }: PageProps<"/prazne-ture">) {
  const sp = await searchParams;
  const values = {
    od: str(sp.od),
    do: str(sp.do),
    datum: /^\d{4}-\d{2}-\d{2}$/.test(str(sp.datum)) ? str(sp.datum) : "",
  };
  const [from, to] = await Promise.all([resolvePlaceText(values.od), resolvePlaceText(values.do)]);
  const trips = await openTrips({ from, to, date: values.datum || undefined });
  return (
    <TripsSearchPage
      title="Prazne ture"
      intro="Kombiji koji se vraćaju prazni ili poluprazni voze jeftinije. Izaberite turu i pošaljite upit samo toj firmi – ponuda stiže po ceni ture."
      trips={trips}
      values={values}
    />
  );
}
