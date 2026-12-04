import { z } from "zod";

import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/permissions";
import { createRateLimiter } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const limiter = createRateLimiter({ windowMs: 10 * 60 * 1000, max: 30 });

const subscribeSchema = z.object({
  endpoint: z.url().max(1000).startsWith("https://"),
  keys: z.object({ p256dh: z.string().min(1).max(200), auth: z.string().min(1).max(100) }),
});
const unsubscribeSchema = z.object({ endpoint: z.string().max(1000) });

function error(message: string, status: number) {
  return Response.json({ error: message }, { status });
}

/** Uključivanje obaveštenja na ovom uređaju (pretplata pripada prijavljenom korisniku). */
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return error("Prijavite se ponovo.", 401);
  if (!limiter.check(user.id).ok) return error("Previše pokušaja. Sačekajte malo.", 429);
  const parsed = subscribeSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return error("Neispravan zahtev.", 400);
  const { endpoint, keys } = parsed.data;
  const userAgent = req.headers.get("user-agent")?.slice(0, 300) ?? null;
  // Isti uređaj (endpoint) može da pređe na drugi nalog – tada pripada novom korisniku.
  await db.pushSubscription.upsert({
    where: { endpoint },
    create: { userId: user.id, endpoint, p256dh: keys.p256dh, auth: keys.auth, userAgent },
    update: { userId: user.id, p256dh: keys.p256dh, auth: keys.auth, userAgent },
  });
  return Response.json({ ok: true });
}

/** Isključivanje obaveštenja na ovom uređaju. */
export async function DELETE(req: Request) {
  const user = await getCurrentUser();
  if (!user) return error("Prijavite se ponovo.", 401);
  const parsed = unsubscribeSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return error("Neispravan zahtev.", 400);
  await db.pushSubscription.deleteMany({
    where: { endpoint: parsed.data.endpoint, userId: user.id },
  });
  return Response.json({ ok: true });
}
