import { z } from "zod";

import { searchAddresses } from "@/lib/geo-server";
import { clientIp, createRateLimiter } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const limiter = createRateLimiter({ windowMs: 60 * 1000, max: 60 });

const querySchema = z.object({
  q: z.string().min(3).max(120),
  lat: z.coerce.number().min(40).max(48).optional(),
  lng: z.coerce.number().min(17).max(25).optional(),
  city: z.string().max(60).optional(),
});

/** Predlog adresa za formu upita (server poziva Photon, da ključevi i limiti ostanu kod nas). */
export async function GET(request: Request) {
  if (!limiter.check(clientIp(request.headers)).ok) {
    return Response.json({ results: [] }, { status: 429 });
  }
  const params = Object.fromEntries(new URL(request.url).searchParams);
  const parsed = querySchema.safeParse(params);
  if (!parsed.success) return Response.json({ results: [] });
  const { q, lat, lng, city } = parsed.data;
  const results = await searchAddresses(
    q,
    lat !== undefined && lng !== undefined ? { lat, lng } : undefined,
    city,
  );
  return Response.json({ results }, { headers: { "Cache-Control": "private, max-age=300" } });
}
