import Link from "next/link";

import { cn } from "@/lib/utils";
import { searchStateFrom } from "@/server/queries/search";

import { CompanySearch } from "./company-search";

type Params = Record<string, string | string[] | undefined>;

/**
 * SEO stranice `/prevoz/[grad]` i `/prevoz/[grad]/[usluga]`: ista pretraga kao na početnoj,
 * sa mestom = centar grada i (opciono) uslugom.
 */
export async function CitySearchPage({
  city,
  service,
  services,
  searchParams,
}: {
  city: { name: string; slug: string; lat: number; lng: number };
  service: { id: string; name: string; slug: string } | null;
  services: { id: string; name: string; slug: string }[];
  searchParams: Params;
}) {
  const state = await searchStateFrom(searchParams, {
    place: { label: city.name, lat: city.lat, lng: city.lng },
    service,
  });
  const path = service ? `/prevoz/${city.slug}/${service.slug}` : `/prevoz/${city.slug}`;
  return (
    <>
      <div className="bg-brand text-white">
        <div className="mx-auto grid max-w-6xl gap-3 px-4 py-6">
          <h1 className="text-2xl font-bold sm:text-3xl">
            {service ? `${service.name} – ${city.name}` : `Kombi prevoz ${city.name}`}
          </h1>
          <nav className="flex gap-2 overflow-x-auto pb-1" aria-label="Usluge">
            {[null, ...services].map((s) => (
              <Link
                key={s?.id ?? "sve"}
                href={s ? `/prevoz/${city.slug}/${s.slug}` : `/prevoz/${city.slug}`}
                className={cn(
                  "shrink-0 rounded-full border border-white/30 px-3 py-1.5 text-sm",
                  (service?.id ?? null) === (s?.id ?? null)
                    ? "text-brand bg-white font-medium"
                    : "hover:bg-white/10",
                )}
              >
                {s?.name ?? "Sve usluge"}
              </Link>
            ))}
          </nav>
        </div>
      </div>
      <CompanySearch path={path} state={state} />
    </>
  );
}
