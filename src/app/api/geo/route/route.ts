import { z } from "zod";

import { routeDistanceKm } from "@/lib/geo-server";
import { clientIp, createRateLimiter } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const limiter = createRateLimiter({ windowMs: 60 * 1000, max: 30 });

const bodySchema = z.object({
  points: z
    .array(z.object({ lat: z.number().min(40).max(48), lng: z.number().min(17).max(25) }))
    .min(2)
    .max(4),
});

/** Dužina rute za okvirnu cenu u formi (konačna se računa ponovo pri slanju). */
export async function POST(request: Request) {
  if (!limiter.check(clientIp(request.headers)).ok)
    return Response.json({ error: "limit" }, { status: 429 });
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "invalid" }, { status: 400 });
  return Response.json(await routeDistanceKm(parsed.data.points));
}
