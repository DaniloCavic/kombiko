import { BadgeCheck, MapPin, Star, Truck } from "lucide-react";
import Link from "next/link";

import { AddToRequest } from "@/components/search/selection";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { publicFileUrl } from "@/lib/files";
import { formatRsd, plural } from "@/lib/format";
import type { ListingCard } from "@/lib/listing";

/** Kratak opis kombija firme: broj, najveća nosivost, rampa, cerada, hladnjača. */
function vehicleSummary(card: ListingCard): string {
  const n = card.vehicles.length;
  const parts = [`${n} ${plural(n, ["kombi", "kombija", "kombija"])}`];
  if (card.maxPayload) parts.push(`do ${card.maxPayload.toLocaleString("sr-RS")} kg`);
  if (card.vehicles.some((v) => v.hasLift)) parts.push("rampa");
  if (card.vehicles.some((v) => v.body === "TARP")) parts.push("cerada");
  if (card.vehicles.some((v) => v.body === "OPEN")) parts.push("otvoren");
  if (card.vehicles.some((v) => v.isRefrigerated)) parts.push("hladnjača");
  return parts.join(" · ");
}

/** Kartica firme u pretrazi (kao na Bookingu): slika, ocena, udaljenost, cena, upit. */
export function CompanyCard({
  card,
  requestQuery = "",
}: {
  card: ListingCard;
  /** Dodatni parametri za link „Zatraži ponudu“ (datum, usluga). */
  requestQuery?: string;
}) {
  const photo = card.photoUrl ?? card.logoUrl;
  return (
    <article className="bg-card grid overflow-hidden rounded-xl border sm:grid-cols-[12rem_1fr]">
      <Link
        href={`/f/${card.slug}`}
        className="bg-muted relative block h-40 sm:h-full"
        tabIndex={-1}
        aria-hidden
      >
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={publicFileUrl(photo)!} alt="" className="size-full object-cover" />
        ) : (
          <Truck className="text-brand/40 absolute inset-0 m-auto size-12" />
        )}
        {card.logoUrl && card.photoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={publicFileUrl(card.logoUrl)!}
            alt=""
            className="absolute bottom-2 left-2 size-10 rounded-md border-2 border-white bg-white object-cover shadow"
          />
        ) : null}
      </Link>
      <div className="grid min-w-0 gap-1.5 p-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <h3 className="text-lg leading-tight font-semibold">
            <Link href={`/f/${card.slug}`} className="hover:underline">
              {card.name}
            </Link>
          </h3>
          <span className="bg-brand inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-sm font-semibold text-white">
            <Star className="size-3.5 fill-current" aria-hidden />
            {card.ratingCount ? card.ratingAvg.toFixed(1).replace(".", ",") : "Nova"}
          </span>
        </div>
        <p className="text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-0.5 text-sm">
          <span className="inline-flex items-center gap-1">
            <MapPin className="size-3.5" aria-hidden />
            {card.cityName}
            {card.distanceKm !== null ? (
              <b className="text-foreground font-medium">
                {" "}
                · {card.distanceKm < 1 ? "manje od 1" : card.distanceKm} km od Vas
              </b>
            ) : null}
          </span>
          {card.ratingCount ? (
            <span>
              {card.ratingCount} {plural(card.ratingCount, ["ocena", "ocene", "ocena"])}
            </span>
          ) : null}
          {card.jobsDone ? (
            <span>
              {card.jobsDone} {plural(card.jobsDone, ["posao", "posla", "poslova"])} preko Kombika
            </span>
          ) : null}
          {card.issues ? (
            <span className="text-amber-700">
              {card.issues} {plural(card.issues, ["prijava", "prijave", "prijava"])}
            </span>
          ) : null}
        </p>
        <p className="text-sm">{vehicleSummary(card)}</p>
        <div className="flex flex-wrap gap-1.5">
          {card.featured ? <Badge>Preporučeno</Badge> : null}
          {card.isVerified ? (
            <Badge variant="secondary" className="gap-1">
              <BadgeCheck className="text-brand" aria-hidden /> Registrovana firma
            </Badge>
          ) : null}
          {card.hasWorkers ? <Badge variant="outline">Sa radnicima</Badge> : null}
        </div>
        <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
          <p className="text-brand text-lg font-semibold">
            {card.minPrice ? `od ${formatRsd(card.minPrice)}` : "Cena na upit"}
          </p>
          <div className="flex flex-wrap gap-2">
            <AddToRequest slug={card.slug} name={card.name} />
            <Button asChild size="sm">
              <Link href={`/zatrazi-ponudu?firma=${card.slug}${requestQuery}`}>Zatraži ponudu</Link>
            </Button>
          </div>
        </div>
      </div>
    </article>
  );
}
