import { List, Map as MapIcon } from "lucide-react";
import Link from "next/link";

import { CompaniesMapLazy } from "@/components/map/companies-map-lazy";
import { CompanyCard } from "@/components/public/company-card";
import { Button } from "@/components/ui/button";
import { plural } from "@/lib/format";
import type { LatLng } from "@/lib/geo";
import {
  activeFilterCount,
  applyFilters,
  BODY_OPTIONS,
  CARGO_FILTERS,
  DISTANCE_OPTIONS,
  filtersToParams,
  LENGTH_OPTIONS,
  type ListingFilters,
  PAYLOAD_OPTIONS,
  RATING_OPTIONS,
  sortCards,
  VOLUME_OPTIONS,
} from "@/lib/listing";
import { cn } from "@/lib/utils";
import { listingCards } from "@/server/queries/listing";

import { FiltersDrawer } from "./filters-drawer";
import { SelectionBar } from "./selection";

export type SearchState = {
  /** Traženo mesto (grad ili adresa). */
  place: { label: string; lat: number; lng: number } | null;
  /** Odredište („Dokle“), opciono: prenosi se u formular upita. */
  dest: { label: string; lat: number | null; lng: number | null } | null;
  service: { id: string; slug: string; name: string } | null;
  date: string;
  view: "lista" | "mapa";
  filters: ListingFilters;
};

const select = "bg-background h-9 w-full rounded-md border px-2 text-sm";
const check = "size-4 accent-[var(--brand)]";

/**
 * Pretraga firmi (sprint P): lista ili mapa, filteri sa strane, izbor firmi za upit.
 * `path` je stranica na kojoj je pretraga (početna ili SEO stranica grada/usluge).
 */
export async function CompanySearch({ path, state }: { path: string; state: SearchState }) {
  const point: LatLng | null = state.place ? { lat: state.place.lat, lng: state.place.lng } : null;
  const all = await listingCards({ point, serviceId: state.service?.id });
  const f = state.filters;
  const cards = sortCards(applyFilters(all, f), f.sort);

  // Parametri pretrage koji se čuvaju kroz filtere i prekidač Lista / Mapa.
  const keep: [string, string][] = [];
  if (state.place) {
    keep.push(
      ["mesto", state.place.label],
      ["lat", String(state.place.lat)],
      ["lng", String(state.place.lng)],
    );
  }
  if (state.service && path === "/") keep.push(["usluga", state.service.slug]);
  if (state.date) keep.push(["datum", state.date]);
  if (state.dest) {
    keep.push(["do", state.dest.label]);
    if (state.dest.lat !== null && state.dest.lng !== null) {
      keep.push(["doLat", String(state.dest.lat)], ["doLng", String(state.dest.lng)]);
    }
  }
  const href = (extra: [string, string][], view = state.view) => {
    const q = new URLSearchParams([
      ...keep,
      ...extra,
      ...(view === "mapa" ? [["prikaz", "mapa"]] : []),
    ] as [string, string][]);
    const s = q.toString();
    return `${path}${s ? `?${s}` : ""}#firme`;
  };
  const filterParams = filtersToParams(f);
  // Parametri koji se prenose u formular upita: datum, usluga, polazna i odredišna adresa.
  const requestParams = new URLSearchParams();
  if (state.date) requestParams.set("datum", state.date);
  if (state.service) requestParams.set("usluga", state.service.slug);
  if (state.place) {
    requestParams.set("od", state.place.label);
    requestParams.set("odLat", String(state.place.lat));
    requestParams.set("odLng", String(state.place.lng));
  }
  if (state.dest) {
    requestParams.set("do", state.dest.label);
    if (state.dest.lat !== null && state.dest.lng !== null) {
      requestParams.set("doLat", String(state.dest.lat));
      requestParams.set("doLng", String(state.dest.lng));
    }
  }
  const requestQuery = requestParams.size ? `&${requestParams}` : "";
  const count = activeFilterCount(f);

  return (
    <div id="firme" className="mx-auto grid max-w-6xl scroll-mt-20 gap-4 px-4 py-6 pb-24">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">
            {cards.length} {plural(cards.length, ["firma", "firme", "firmi"])}
            {state.place ? ` za ${state.place.label}` : " u Srbiji"}
          </h2>
          <p className="text-muted-foreground text-sm">
            {state.place
              ? "Firme čiji krug rada pokriva ovo mesto. Udaljenost je od baze firme."
              : "Upišite mesto da vidite firme koje tu rade i koliko su udaljene."}
          </p>
        </div>
        <div className="bg-muted flex rounded-lg p-1 text-sm">
          {(["lista", "mapa"] as const).map((v) => (
            <Link
              key={v}
              href={href(filterParams, v)}
              aria-current={state.view === v ? "page" : undefined}
              className={cn(
                "inline-flex items-center gap-1 rounded-md px-3 py-1.5",
                state.view === v
                  ? "bg-background text-brand font-semibold shadow-sm"
                  : "text-foreground/80",
              )}
            >
              {v === "lista" ? (
                <List className="size-4" aria-hidden />
              ) : (
                <MapIcon className="size-4" aria-hidden />
              )}
              {v === "lista" ? "Lista" : "Mapa"}
            </Link>
          ))}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[16rem_1fr]">
        <FiltersDrawer count={count}>
          <form
            method="get"
            action={`${path}#firme`}
            className="bg-card grid gap-4 rounded-xl border p-4 text-sm"
          >
            {keep.map(([k, v]) => (
              <input key={k} type="hidden" name={k} value={v} />
            ))}
            {state.view === "mapa" ? <input type="hidden" name="prikaz" value="mapa" /> : null}

            <label className="grid gap-1 font-medium">
              Redosled
              <select name="sort" defaultValue={f.sort} className={select}>
                <option value="preporuceno">Preporučeno</option>
                <option value="ocena">Najbolja ocena</option>
                <option value="cena">Najniža cena</option>
                {state.place ? <option value="udaljenost">Najbliže</option> : null}
              </select>
            </label>

            {state.place ? (
              <label className="grid gap-1 font-medium">
                Udaljenost od mesta
                <select name="udaljenost" defaultValue={f.udaljenost ?? ""} className={select}>
                  <option value="">Bilo koja</option>
                  {DISTANCE_OPTIONS.map((d) => (
                    <option key={d} value={d}>
                      do {d} km
                    </option>
                  ))}
                </select>
              </label>
            ) : null}

            <fieldset className="grid gap-1.5">
              <legend className="mb-1 font-medium">Tip kombija</legend>
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  name="karoserija"
                  value=""
                  defaultChecked={!f.karoserija}
                  className={check}
                />
                Bilo koji
              </label>
              {BODY_OPTIONS.map((b) => (
                <label key={b.key} className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="karoserija"
                    value={b.key}
                    defaultChecked={f.karoserija === b.key}
                    className={check}
                  />
                  {b.label}
                </label>
              ))}
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  name="rampa"
                  value="1"
                  defaultChecked={f.rampa}
                  className={check}
                />
                Hidraulična rampa
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  name="hladnjaca"
                  value="1"
                  defaultChecked={f.hladnjaca}
                  className={check}
                />
                Hladnjača
              </label>
            </fieldset>

            <label className="grid gap-1 font-medium">
              Nosivost najmanje
              <select name="nosivost" defaultValue={f.nosivost ?? ""} className={select}>
                <option value="">Bilo koja</option>
                {PAYLOAD_OPTIONS.map((p) => (
                  <option key={p} value={p}>
                    {p.toLocaleString("sr-RS")} kg
                  </option>
                ))}
              </select>
            </label>
            <div className="grid grid-cols-2 gap-2">
              <label className="grid gap-1 font-medium">
                Zapremina
                <select name="zapremina" defaultValue={f.zapremina ?? ""} className={select}>
                  <option value="">Bilo koja</option>
                  {VOLUME_OPTIONS.map((v) => (
                    <option key={v} value={v}>
                      {v}+ m³
                    </option>
                  ))}
                </select>
              </label>
              <label className="grid gap-1 font-medium">
                Dužina prostora
                <select name="duzina" defaultValue={f.duzina ?? ""} className={select}>
                  <option value="">Bilo koja</option>
                  {LENGTH_OPTIONS.map((l) => (
                    <option key={l} value={l}>
                      {l}+ m
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <fieldset className="grid gap-1.5">
              <legend className="mb-1 font-medium">Poseban teret</legend>
              {CARGO_FILTERS.map((c) => (
                <label key={c.key} className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    name="teret"
                    value={c.key}
                    defaultChecked={f.teret.includes(c.key)}
                    className={check}
                  />
                  {c.label}
                </label>
              ))}
            </fieldset>

            <fieldset className="grid gap-1.5">
              <legend className="mb-1 font-medium">Firma</legend>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  name="radnici"
                  value="1"
                  defaultChecked={f.radnici}
                  className={check}
                />
                Sa radnicima (utovar, nošenje)
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  name="registrovana"
                  value="1"
                  defaultChecked={f.registrovana}
                  className={check}
                />
                Registrovana firma (PIB)
              </label>
            </fieldset>
            <label className="grid gap-1 font-medium">
              Ocena najmanje
              <select name="ocena" defaultValue={f.ocena ?? ""} className={select}>
                <option value="">Bilo koja</option>
                {RATING_OPTIONS.map((r) => (
                  <option key={r} value={r}>
                    {String(r).replace(".", ",")}+
                  </option>
                ))}
              </select>
            </label>

            <Button type="submit">Prikaži firme</Button>
            {count || f.sort !== "preporuceno" ? (
              <Link href={href([])} className="text-brand text-center underline">
                Poništi filtere
              </Link>
            ) : null}
          </form>
        </FiltersDrawer>

        <div className="grid h-fit gap-3">
          {state.view === "mapa" ? (
            <CompaniesMapLazy
              point={point}
              requestQuery={requestQuery}
              companies={cards.map((c) => ({
                slug: c.slug,
                name: c.name,
                base: c.base,
                rating: c.ratingCount ? c.ratingAvg.toFixed(1).replace(".", ",") : "Nova firma",
                minPrice: c.minPrice,
                distanceKm: c.distanceKm,
              }))}
            />
          ) : null}
          {cards.length ? (
            cards.map((c) => <CompanyCard key={c.id} card={c} requestQuery={requestQuery} />)
          ) : (
            <div className="bg-card text-muted-foreground grid gap-3 rounded-xl border p-6 text-center">
              <p>
                {all.length
                  ? "Nijedna firma ne odgovara filterima. Probajte sa manje filtera."
                  : "Za ovo mesto još nema firmi. Pošaljite upit – javićemo se firmama iz šire okoline."}
              </p>
            </div>
          )}
          <div className="bg-brand-surface grid gap-2 rounded-xl p-4 text-sm sm:flex sm:items-center sm:justify-between">
            <p>
              <b>Ne želite da birate?</b> Pošaljite jedan upit, a ponude šalju sve firme koje rade u
              vašem kraju.
            </p>
            <Button asChild variant="outline" className="shrink-0">
              <Link href={`/zatrazi-ponudu?${requestQuery.slice(1)}`}>Pošalji upit svima</Link>
            </Button>
          </div>
        </div>
      </div>
      <SelectionBar query={requestParams.toString()} />
    </div>
  );
}
