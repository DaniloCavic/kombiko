"use client";

import { CalendarDays, MapPin, Search, Truck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { AddressAutocomplete } from "@/components/request/address-autocomplete";
import { Button } from "@/components/ui/button";

export type SearchPlace = { label: string; lat: number; lng: number };

/**
 * Traka pretrage (kao na Bookingu): gde, šta, kada. Mesto može biti grad ili tačna adresa.
 * Bez izbora sa liste pretraga ide bez mesta (sve firme).
 */
export function SearchBar({
  services,
  initial,
  today,
}: {
  services: { slug: string; name: string }[];
  initial: { place: SearchPlace | null; service: string; date: string };
  today: string;
}) {
  const router = useRouter();
  const [place, setPlace] = useState({
    address: initial.place?.label ?? "",
    lat: initial.place?.lat ?? null,
    lng: initial.place?.lng ?? null,
  } as { address: string; lat: number | null; lng: number | null });
  const [service, setService] = useState(initial.service);
  const [date, setDate] = useState(initial.date);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const q = new URLSearchParams();
    if (place.lat !== null && place.lng !== null) {
      q.set("mesto", place.address);
      q.set("lat", place.lat.toFixed(5));
      q.set("lng", place.lng.toFixed(5));
    }
    if (service) q.set("usluga", service);
    if (date) q.set("datum", date);
    router.push(`/?${q}#firme`);
  }

  return (
    <form
      onSubmit={submit}
      className="text-foreground grid gap-2 rounded-2xl bg-white p-3 shadow-lg md:grid-cols-[2fr_1.3fr_1fr_auto] md:items-end"
      role="search"
    >
      <label className="grid gap-1 text-sm">
        <span className="flex items-center gap-1 font-medium">
          <MapPin className="text-brand-accent size-4" aria-hidden /> Gde
        </span>
        <AddressAutocomplete
          id="search-place"
          value={place}
          placeholder="Grad ili adresa, npr. Novi Sad"
          hideHint
          onChange={setPlace}
        />
      </label>
      <label className="grid gap-1 text-sm">
        <span className="flex items-center gap-1 font-medium">
          <Truck className="text-brand-accent size-4" aria-hidden /> Šta prevozite
        </span>
        <select
          value={service}
          onChange={(e) => setService(e.target.value)}
          className="bg-background h-10 rounded-md border px-3 text-base"
        >
          <option value="">Sve usluge</option>
          {services.map((s) => (
            <option key={s.slug} value={s.slug}>
              {s.name}
            </option>
          ))}
        </select>
      </label>
      <label className="grid gap-1 text-sm">
        <span className="flex items-center gap-1 font-medium">
          <CalendarDays className="text-brand-accent size-4" aria-hidden /> Kada (opciono)
        </span>
        <input
          type="date"
          min={today}
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="bg-background h-10 rounded-md border px-3 text-base"
        />
      </label>
      <Button type="submit" size="lg" className="h-10">
        <Search aria-hidden /> Traži
      </Button>
    </form>
  );
}
