import { Route } from "lucide-react";
import Link from "next/link";

import { TripCard } from "@/components/trips/trip-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { plural } from "@/lib/format";
import type { PublicTrip } from "@/server/queries/public-trips";

/** Lista praznih tura sa pretragom po relaciji i datumu (K8). */
export function TripsSearchPage({
  title,
  intro,
  trips,
  values,
}: {
  title: string;
  intro: string;
  trips: PublicTrip[];
  values: { od: string; do: string; datum: string };
}) {
  return (
    <div className="mx-auto grid w-full max-w-5xl gap-6 px-4 py-8">
      <div>
        <h1 className="text-2xl font-semibold sm:text-3xl">{title}</h1>
        <p className="text-muted-foreground mt-1 max-w-2xl">{intro}</p>
      </div>
      <form
        action="/prazne-ture"
        method="get"
        className="bg-card grid gap-3 rounded-xl border p-4 sm:grid-cols-[1fr_1fr_12rem_auto] sm:items-end"
      >
        <label className="grid gap-1 text-sm font-medium">
          Od
          <Input name="od" defaultValue={values.od} placeholder="npr. Novi Sad" />
        </label>
        <label className="grid gap-1 text-sm font-medium">
          Do
          <Input name="do" defaultValue={values.do} placeholder="npr. Beograd" />
        </label>
        <label className="grid gap-1 text-sm font-medium">
          Datum
          <Input type="date" name="datum" defaultValue={values.datum} />
        </label>
        <Button type="submit">Traži ture</Button>
      </form>

      <p className="font-medium">
        {trips.length} {plural(trips.length, ["tura", "ture", "tura"])}
      </p>
      {trips.length === 0 ? (
        <div className="bg-card rounded-xl border p-6 text-center">
          <Route className="text-muted-foreground mx-auto size-8" aria-hidden />
          <p className="mt-2">Trenutno nema praznih tura za ovu pretragu.</p>
          <p className="text-muted-foreground mt-1 text-sm">
            Pošaljite običan upit – firme u blizini šalju ponude.
          </p>
          <Button asChild className="mt-3">
            <Link href="/zatrazi-ponudu">Zatraži ponudu</Link>
          </Button>
        </div>
      ) : (
        <div className="grid gap-3">
          {trips.map((t) => (
            <TripCard key={t.id} trip={t} />
          ))}
        </div>
      )}
    </div>
  );
}
