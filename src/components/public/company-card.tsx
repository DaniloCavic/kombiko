import { BadgeCheck, Star, Truck } from "lucide-react";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { publicFileUrl } from "@/lib/files";
import { formatRsd, plural } from "@/lib/format";
import type { ListingCard } from "@/lib/listing";

export function CompanyCard({ card, canRequest }: { card: ListingCard; canRequest: boolean }) {
  return (
    <article className="bg-card flex gap-3 rounded-xl border p-4">
      <Link
        href={`/f/${card.slug}`}
        className="bg-muted size-16 shrink-0 overflow-hidden rounded-lg border"
        tabIndex={-1}
        aria-hidden
      >
        {card.logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={publicFileUrl(card.logoUrl)!} alt="" className="size-full object-cover" />
        ) : (
          <Truck className="text-brand m-auto mt-4 size-7" />
        )}
      </Link>
      <div className="grid min-w-0 flex-1 gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-semibold">
            <Link href={`/f/${card.slug}`} className="hover:underline">
              {card.name}
            </Link>
          </h3>
          {card.featured ? <Badge>Preporučeno</Badge> : null}
          {card.isVerified ? (
            <Badge variant="secondary" className="gap-1">
              <BadgeCheck className="text-brand" aria-hidden /> Registrovana firma
            </Badge>
          ) : null}
        </div>
        <p className="text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-0.5 text-sm">
          <span className="inline-flex items-center gap-1">
            <Star className="size-4 fill-amber-400 text-amber-400" aria-hidden />
            {card.ratingCount
              ? `${card.ratingAvg.toFixed(1).replace(".", ",")} (${card.ratingCount})`
              : "Nova firma"}
          </span>
          {card.maxPayload ? <span>do {card.maxPayload.toLocaleString("sr-RS")} kg</span> : null}
          {card.worksWeekends ? <span>radi vikendom</span> : null}
          {card.jobsDone ? (
            <span>
              {card.jobsDone} {plural(card.jobsDone, ["posao", "posla", "poslova"])} preko Kombika
            </span>
          ) : null}
          {card.issues ? (
            <span className="text-amber-700">
              {card.issues} {plural(card.issues, ["prijava", "prijave", "prijava"])}
            </span>
          ) : card.jobsDone ? (
            <span className="text-emerald-700">bez prijava</span>
          ) : null}
        </p>
        <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
          <p className="text-brand font-semibold">
            {card.minPrice ? `od ${formatRsd(card.minPrice)}` : "Cena na upit"}
          </p>
          {canRequest ? (
            <Button asChild size="sm">
              <Link href={`/zatrazi-ponudu?firma=${card.slug}`}>Zatraži ponudu</Link>
            </Button>
          ) : (
            <Button asChild size="sm" variant="outline">
              <Link href={`/f/${card.slug}`}>Profil</Link>
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}
