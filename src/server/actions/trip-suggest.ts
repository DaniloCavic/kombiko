"use server";

import { headers } from "next/headers";
import { z } from "zod";

import { formatRsd } from "@/lib/format";
import { clientIp, createRateLimiter } from "@/lib/rate-limit";
import { matchesTrip, tripPriceLabel, tripWindowLabel } from "@/lib/return-trips";
import { openTrips } from "@/server/queries/public-trips";

const limiter = createRateLimiter({ windowMs: 10 * 60 * 1000, max: 60 });

const point = z.object({ lat: z.number().min(41).max(47), lng: z.number().min(18).max(24) });
const inputSchema = z.object({
  pickup: point,
  dropoff: point,
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  flexible: z.boolean(),
});

export type SuggestedTrip = {
  id: string;
  companyName: string;
  route: string;
  when: string;
  price: string;
};

/** K5: prazne ture koje odgovaraju upitu (preuzimanje, dostava i datum) – predlog u formi. */
export async function suggestTrips(input: z.input<typeof inputSchema>): Promise<SuggestedTrip[]> {
  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) return [];
  if (!limiter.check(clientIp(await headers())).ok) return [];
  const d = parsed.data;
  const trips = await openTrips({ take: 500 });
  return trips
    .filter((t) =>
      matchesTrip(
        {
          from: t.from,
          to: t.to,
          departFrom: t.departFrom,
          departTo: t.departTo,
          maxDetourKm: t.maxDetourKm,
        },
        { pickup: d.pickup, dropoff: d.dropoff, date: d.date, flexible: d.flexible },
      ),
    )
    .slice(0, 3)
    .map((t) => ({
      id: t.id,
      companyName: t.company.name,
      route: `${t.fromName} → ${t.toName}`,
      when: tripWindowLabel(t.departFrom, t.departTo),
      price: tripPriceLabel(t, formatRsd),
    }));
}
