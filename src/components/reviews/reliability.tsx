import { CircleAlert, CircleCheck, Info, MessageSquareReply } from "lucide-react";

import { formatDateOnly } from "@/lib/format";
import { type Reliability, reliabilityLines } from "@/lib/reliability";
import { cn } from "@/lib/utils";

import { Stars } from "./stars";

/** K9: pouzdanost firme u nekoliko redova (profil, ponude). */
export function ReliabilityList({
  reliability,
  className,
}: {
  reliability: Reliability;
  className?: string;
}) {
  return (
    <ul className={cn("grid gap-1 text-sm", className)}>
      {reliabilityLines(reliability).map((l) => (
        <li key={l.text} className="flex items-start gap-1.5">
          {l.tone === "good" ? (
            <CircleCheck className="mt-0.5 size-4 shrink-0 text-emerald-600" aria-hidden />
          ) : l.tone === "warn" ? (
            <CircleAlert className="mt-0.5 size-4 shrink-0 text-amber-600" aria-hidden />
          ) : (
            <Info className="text-muted-foreground mt-0.5 size-4 shrink-0" aria-hidden />
          )}
          <span>
            {l.text}
            {l.note ? <span className="text-muted-foreground"> ({l.note})</span> : null}
          </span>
        </li>
      ))}
    </ul>
  );
}

export type ReviewView = {
  id: string;
  rating: number;
  comment: string | null;
  authorName: string;
  reply: string | null;
  damageReported: boolean;
  damageDescription?: string | null;
  isReported: boolean;
  createdAt: Date;
};

/** Jedna ocena sa odgovorom firme; `compact` skraćuje tekst (uz ponude). */
export function ReviewItem({ review, compact = false }: { review: ReviewView; compact?: boolean }) {
  const cut = (t: string) => (compact && t.length > 140 ? `${t.slice(0, 140)}…` : t);
  return (
    <div className="grid gap-1 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <Stars rating={review.rating} />
        <span className="font-medium">{review.authorName}</span>
        <span className="text-muted-foreground text-xs">{formatDateOnly(review.createdAt)}</span>
        {review.damageReported ? (
          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-900">
            Prijavljeno oštećenje
          </span>
        ) : null}
        {review.isReported ? (
          <span className="bg-muted text-muted-foreground rounded-full px-2 py-0.5 text-xs">
            Osporeno, čeka odluku
          </span>
        ) : null}
      </div>
      {review.comment ? <p>{cut(review.comment)}</p> : null}
      {review.damageReported && review.damageDescription && !compact ? (
        <p className="text-muted-foreground">Oštećenje: {review.damageDescription}</p>
      ) : null}
      {review.reply ? (
        <p className="bg-muted flex gap-1.5 rounded-md px-2 py-1">
          <MessageSquareReply className="mt-0.5 size-4 shrink-0" aria-hidden />
          <span>
            <span className="font-medium">Odgovor firme: </span>
            {cut(review.reply)}
          </span>
        </p>
      ) : null}
    </div>
  );
}
