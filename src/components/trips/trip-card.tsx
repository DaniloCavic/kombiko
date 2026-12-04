import { ArrowRight, CalendarDays, Star, Truck } from "lucide-react";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { publicFileUrl } from "@/lib/files";
import { formatRsd } from "@/lib/format";
import { tripPriceLabel, tripWindowLabel } from "@/lib/return-trips";
import type { PublicTrip } from "@/server/queries/public-trips";

/** Kartica prazne ture za klijente: relacija, polazak, prostor, cena i upit samo toj firmi. */
export function TripCard({
  trip,
  showCompany = true,
}: {
  trip: PublicTrip;
  showCompany?: boolean;
}) {
  const body = { VAN: "furgon", TARP: "cerada", OPEN: "otvoren" } as const;
  return (
    <article className="bg-card grid gap-3 rounded-xl border p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <p className="text-lg leading-tight font-semibold">
          {trip.fromName} <ArrowRight className="text-brand-accent inline size-5" aria-hidden />{" "}
          {trip.toName}
        </p>
        <p className="text-brand text-lg font-bold">{tripPriceLabel(trip, formatRsd)}</p>
      </div>
      <p className="text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
        <span className="inline-flex items-center gap-1">
          <CalendarDays className="size-4" aria-hidden />
          {tripWindowLabel(trip.departFrom, trip.departTo)}
          {trip.timeFrom ? ` oko ${trip.timeFrom}` : ""}
        </span>
        <span className="inline-flex items-center gap-1">
          <Truck className="size-4" aria-hidden />
          {trip.freeSpace === "FULL"
            ? "ceo kombi slobodan"
            : `slobodno ${String(trip.freeVolumeM3).replace(".", ",")} m³`}
          {trip.vehicle
            ? ` · ${body[trip.vehicle.bodyType as keyof typeof body] ?? "kombi"}, do ${trip.vehicle.payloadKg.toLocaleString("sr-RS")} kg${trip.vehicle.hasLift ? ", rampa" : ""}`
            : ""}
        </span>
        <span>usput do {trip.maxDetourKm} km od rute</span>
      </p>
      {trip.note ? <p className="text-sm">{trip.note}</p> : null}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-3">
        {showCompany ? (
          <Link
            href={`/f/${trip.company.slug}`}
            className="flex items-center gap-2 hover:underline"
          >
            {trip.company.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={publicFileUrl(trip.company.logoUrl)!}
                alt=""
                className="size-8 rounded-md border object-cover"
              />
            ) : null}
            <span className="font-medium">{trip.company.name}</span>
            {trip.company.ratingCount ? (
              <span className="text-muted-foreground inline-flex items-center gap-0.5 text-sm">
                <Star className="size-3.5 fill-amber-400 text-amber-400" aria-hidden />
                {trip.company.ratingAvg.toFixed(1).replace(".", ",")}
              </span>
            ) : null}
            {trip.pro ? <Badge className="bg-brand">Preporučeno</Badge> : null}
          </Link>
        ) : (
          <span />
        )}
        <Button asChild>
          <Link href={`/zatrazi-ponudu?tura=${trip.id}&datum=${trip.departFrom}`}>
            Pošalji upit za ovu turu
          </Link>
        </Button>
      </div>
    </article>
  );
}
