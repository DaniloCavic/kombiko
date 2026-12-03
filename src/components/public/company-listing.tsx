import Link from "next/link";

import { Button } from "@/components/ui/button";
import {
  applyFilters,
  type ListingFilters,
  PAYLOAD_OPTIONS,
  RATING_OPTIONS,
  sortCards,
} from "@/lib/listing";
import { plural } from "@/lib/format";
import { cn } from "@/lib/utils";
import { listingCards } from "@/server/queries/listing";

import { CompanyCard } from "./company-card";

/** K2: lista firmi po gradu (i usluzi) sa filterima. Filteri su običan GET formular (rade i bez JS-a). */
export async function CompanyListing({
  city,
  service,
  services,
  filters,
}: {
  city: { id: string; name: string; slug: string; isPilot: boolean };
  service: { id: string; name: string; slug: string } | null;
  services: { id: string; name: string; slug: string }[];
  filters: ListingFilters;
}) {
  const all = await listingCards({ cityId: city.id, serviceId: service?.id });
  const cards = sortCards(applyFilters(all, filters), filters.sort);
  const base = service ? `/prevoz/${city.slug}/${service.slug}` : `/prevoz/${city.slug}`;
  const title = service ? `${service.name} – ${city.name}` : `Kombi prevoz ${city.name}`;

  return (
    <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8">
      <div className="grid gap-2">
        <h1 className="text-2xl font-bold sm:text-3xl">{title}</h1>
        <p className="text-muted-foreground">
          {all.length
            ? `${all.length} ${plural(all.length, ["firma", "firme", "firmi"])} sa kombijem u gradu ${city.name}. Uporedite ocene i cene ili pošaljite jedan upit za više ponuda.`
            : `Još nema firmi za ${service ? service.name.toLowerCase() : "kombi prevoz"} u gradu ${city.name}.`}
        </p>
        {city.isPilot ? (
          <Button asChild className="w-full sm:w-fit">
            <Link
              href={`/zatrazi-ponudu?grad=${city.slug}${service ? `&usluga=${service.slug}` : ""}`}
            >
              Pošalji upit do 3 firme
            </Link>
          </Button>
        ) : (
          <p className="bg-muted rounded-lg p-3 text-sm">
            Upite za {city.name} uključujemo uskoro; za sada pogledajte profile firmi.
          </p>
        )}
      </div>

      <nav className="flex gap-2 overflow-x-auto pb-1" aria-label="Usluge">
        <Link
          href={`/prevoz/${city.slug}`}
          className={cn(
            "shrink-0 rounded-full border px-3 py-1.5 text-sm",
            !service ? "border-brand bg-brand text-white" : "bg-card",
          )}
        >
          Sve usluge
        </Link>
        {services.map((s) => (
          <Link
            key={s.id}
            href={`/prevoz/${city.slug}/${s.slug}`}
            className={cn(
              "shrink-0 rounded-full border px-3 py-1.5 text-sm",
              service?.id === s.id ? "border-brand bg-brand text-white" : "bg-card",
            )}
          >
            {s.name}
          </Link>
        ))}
      </nav>

      <div className="grid gap-6 lg:grid-cols-[16rem_1fr]">
        <details
          className="bg-card h-fit rounded-xl border text-sm"
          open={
            filters.radnici ||
            filters.vikend ||
            filters.nosivost !== null ||
            filters.ocena !== null ||
            filters.sort !== "preporuceno"
          }
        >
          <summary className="cursor-pointer p-4 font-semibold">Filteri i redosled</summary>
          <form method="get" action={base} className="grid gap-3 px-4 pb-4">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                name="radnici"
                value="1"
                defaultChecked={filters.radnici}
                className="size-4 accent-[var(--brand)]"
              />
              Sa radnicima
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                name="vikend"
                value="1"
                defaultChecked={filters.vikend}
                className="size-4 accent-[var(--brand)]"
              />
              Radi vikendom
            </label>
            <label className="grid gap-1">
              Najmanja nosivost
              <select
                name="nosivost"
                defaultValue={filters.nosivost ?? ""}
                className="bg-background h-9 rounded-md border px-2"
              >
                <option value="">Bilo koja</option>
                {PAYLOAD_OPTIONS.map((p) => (
                  <option key={p} value={p}>
                    {p.toLocaleString("sr-RS")} kg
                  </option>
                ))}
              </select>
            </label>
            <label className="grid gap-1">
              Najmanja ocena
              <select
                name="ocena"
                defaultValue={filters.ocena ?? ""}
                className="bg-background h-9 rounded-md border px-2"
              >
                <option value="">Bilo koja</option>
                {RATING_OPTIONS.map((r) => (
                  <option key={r} value={r}>
                    {String(r).replace(".", ",")}+
                  </option>
                ))}
              </select>
            </label>
            <label className="grid gap-1">
              Redosled
              <select
                name="sort"
                defaultValue={filters.sort}
                className="bg-background h-9 rounded-md border px-2"
              >
                <option value="preporuceno">Preporučeno</option>
                <option value="ocena">Najbolja ocena</option>
                <option value="cena">Najniža cena</option>
              </select>
            </label>
            <Button type="submit" size="sm">
              Primeni
            </Button>
          </form>
        </details>

        <div className="grid h-fit gap-3">
          {cards.length ? (
            cards.map((c) => <CompanyCard key={c.id} card={c} canRequest={city.isPilot} />)
          ) : (
            <p className="bg-card text-muted-foreground rounded-xl border p-6 text-center">
              {all.length
                ? "Nijedna firma ne odgovara filterima."
                : "Ovde će se pojaviti firme čim se registruju."}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
