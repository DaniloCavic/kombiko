"use client";

import { Loader2, MapPin } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";

import { Input } from "@/components/ui/input";
import type { AddressSuggestion, LatLng } from "@/lib/geo";

/** Polje za adresu sa predlozima (Photon/OpenStreetMap). Bez izbora iz liste koordinate ostaju prazne. */
export function AddressAutocomplete({
  id,
  value,
  near,
  cityName,
  invalid,
  placeholder = "Ulica i broj, npr. Bulevar kralja Aleksandra 100",
  hideHint = false,
  onChange,
}: {
  id: string;
  value: { address: string; lat: number | null; lng: number | null };
  near?: LatLng;
  cityName?: string;
  invalid?: boolean;
  placeholder?: string;
  /** Bez napomene „izaberite iz liste“ (npr. u pretrazi, gde je mesto i grad dovoljan). */
  hideHint?: boolean;
  onChange: (v: { address: string; lat: number | null; lng: number | null }) => void;
}) {
  const [query, setQuery] = useState(value.address);
  const [results, setResults] = useState<AddressSuggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(-1);
  const listId = useId();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Predlozi se traže samo kad korisnik kuca (ne pri učitavanju stranice sa već upisanom adresom).
  const typed = useRef(false);

  useEffect(() => {
    if (timer.current) clearTimeout(timer.current);
    if (!typed.current) return;
    if (query.trim().length < 3) return; // lista se tada i ne prikazuje
    timer.current = setTimeout(async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams({ q: query });
        if (near) {
          params.set("lat", String(near.lat));
          params.set("lng", String(near.lng));
        }
        if (cityName) params.set("city", cityName);
        const res = await fetch(`/api/geo/search?${params}`);
        const json = (await res.json()) as { results?: AddressSuggestion[] };
        setResults(json.results ?? []);
        // Lista se otvara samo dok je korisnik u polju (ne posle slanja pretrage).
        setOpen(document.activeElement?.id === id);
        setActive(-1);
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 350);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [query, near, cityName, id]);

  function choose(s: AddressSuggestion) {
    typed.current = false;
    setQuery(s.label);
    setOpen(false);
    onChange({ address: s.label, lat: s.lat, lng: s.lng });
  }

  return (
    <div className="relative">
      <Input
        id={id}
        value={query}
        autoComplete="off"
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-invalid={invalid}
        placeholder={placeholder}
        onChange={(e) => {
          typed.current = true;
          setQuery(e.target.value);
          onChange({ address: e.target.value, lat: null, lng: null });
        }}
        onFocus={() => results.length && setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onKeyDown={(e) => {
          if (e.key === "Escape" || (e.key === "Enter" && active < 0)) {
            setOpen(false);
            return;
          }
          if (!open || results.length === 0) return;
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setActive((a) => Math.min(results.length - 1, a + 1));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActive((a) => Math.max(0, a - 1));
          } else if (e.key === "Enter" && active >= 0) {
            e.preventDefault();
            choose(results[active]);
          }
        }}
      />
      {loading ? (
        <Loader2
          className="text-muted-foreground absolute top-3 right-3 size-4 animate-spin"
          aria-hidden
        />
      ) : null}
      {open && query.trim().length >= 3 ? (
        <ul
          id={listId}
          role="listbox"
          className="bg-popover absolute z-[1100] mt-1 max-h-64 w-full overflow-auto rounded-md border shadow-md"
        >
          {results.length === 0 && !loading ? (
            <li className="text-muted-foreground px-3 py-2 text-sm">
              Nema predloga. Proverite naziv ulice ili ostavite adresu kako je upisana.
            </li>
          ) : (
            results.map((s, i) => (
              <li
                key={s.label}
                role="option"
                aria-selected={i === active}
                onMouseDown={(e) => {
                  e.preventDefault();
                  choose(s);
                }}
                className={`flex cursor-pointer items-start gap-2 px-3 py-2 text-sm ${i === active ? "bg-accent" : "hover:bg-accent"}`}
              >
                <MapPin className="text-brand-accent mt-0.5 size-4 shrink-0" aria-hidden />
                {s.label}
              </li>
            ))
          )}
        </ul>
      ) : null}
      {!hideHint && value.address.length >= 3 && value.lat === null ? (
        <p className="text-muted-foreground mt-1 text-xs">
          Izaberite adresu iz liste da bi ruta i cena bile tačnije.
        </p>
      ) : null}
    </div>
  );
}
