"use client";

import { CalendarDays, CircleDot, MapPin, Package, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { AddressAutocomplete } from "@/components/request/address-autocomplete";
import { Button } from "@/components/ui/button";

export type SearchPlace = { label: string; lat: number; lng: number };
type Addr = { address: string; lat: number | null; lng: number | null };

const label = "flex items-center gap-1.5 text-sm font-semibold text-brand";
const field = "bg-background h-11 w-full rounded-md border px-3 text-base";

/**
 * Pretraga na početnoj: odakle (polazna tačka, po njoj se traže firme i računa udaljenost),
 * dokle (opciono, prenosi se u upit), šta i kada.
 */
export function SearchBar({
  services,
  initial,
  today,
}: {
  services: { slug: string; name: string }[];
  initial: {
    place: SearchPlace | null;
    dest: { label: string; lat: number | null; lng: number | null } | null;
    service: string;
    date: string;
  };
  today: string;
}) {
  const router = useRouter();
  const [from, setFrom] = useState<Addr>({
    address: initial.place?.label ?? "",
    lat: initial.place?.lat ?? null,
    lng: initial.place?.lng ?? null,
  });
  const [to, setTo] = useState<Addr>({
    address: initial.dest?.label ?? "",
    lat: initial.dest?.lat ?? null,
    lng: initial.dest?.lng ?? null,
  });
  const [service, setService] = useState(initial.service);
  const [date, setDate] = useState(initial.date);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const q = new URLSearchParams();
    const fromText = from.address.trim();
    if (fromText) {
      q.set("mesto", fromText);
      if (from.lat !== null && from.lng !== null) {
        q.set("lat", from.lat.toFixed(5));
        q.set("lng", from.lng.toFixed(5));
      }
    }
    const toText = to.address.trim();
    if (toText) {
      q.set("do", toText);
      if (to.lat !== null && to.lng !== null) {
        q.set("doLat", to.lat.toFixed(5));
        q.set("doLng", to.lng.toFixed(5));
      }
    }
    if (service) q.set("usluga", service);
    if (date) q.set("datum", date);
    router.push(`/?${q}#firme`);
  }

  return (
    <form
      onSubmit={submit}
      className="text-foreground grid gap-3 rounded-2xl bg-white p-4 shadow-xl sm:grid-cols-2 lg:grid-cols-[1.5fr_1.5fr_1.1fr_1fr_auto] lg:items-end"
      role="search"
      aria-label="Pretraga prevoznika"
    >
      <div className="grid gap-1">
        <label htmlFor="search-place" className={label}>
          <CircleDot className="text-brand-accent size-4" aria-hidden /> Odakle vam treba usluga?
        </label>
        <AddressAutocomplete
          id="search-place"
          value={from}
          placeholder="Mesto ili adresa polaska"
          hideHint
          onChange={setFrom}
        />
      </div>
      <div className="grid gap-1">
        <label htmlFor="search-dest" className={label}>
          <MapPin className="text-brand-accent size-4" aria-hidden /> Dokle?{" "}
          <span className="text-muted-foreground font-normal">(opciono)</span>
        </label>
        <AddressAutocomplete
          id="search-dest"
          value={to}
          placeholder="Mesto ili adresa dostave"
          hideHint
          onChange={setTo}
        />
      </div>
      <div className="grid gap-1">
        <label htmlFor="search-service" className={label}>
          <Package className="text-brand-accent size-4" aria-hidden /> Šta prevozite?
        </label>
        <select
          id="search-service"
          value={service}
          onChange={(e) => setService(e.target.value)}
          className={field}
        >
          <option value="">Sve usluge</option>
          {services.map((s) => (
            <option key={s.slug} value={s.slug}>
              {s.name}
            </option>
          ))}
        </select>
      </div>
      <div className="grid gap-1">
        <label htmlFor="search-date" className={label}>
          <CalendarDays className="text-brand-accent size-4" aria-hidden /> Kada?{" "}
          <span className="text-muted-foreground font-normal">(opciono)</span>
        </label>
        <input
          id="search-date"
          type="date"
          min={today}
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className={field}
        />
      </div>
      <Button type="submit" size="lg" className="h-11 sm:col-span-2 lg:col-span-1">
        <Search aria-hidden /> Pronađi prevoznike
      </Button>
    </form>
  );
}
