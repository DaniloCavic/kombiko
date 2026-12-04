import { timingSafeEqual } from "node:crypto";

import { runDaily } from "@/server/services/cron";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/** Tajna u zaglavlju `Authorization: Bearer <CRON_SECRET>` (ili `x-cron-secret`). */
function authorized(req: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret || secret === "promeni-me") return false;
  const header =
    req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ??
    req.headers.get("x-cron-secret") ??
    "";
  const a = Buffer.from(header);
  const b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}

async function handle(req: Request) {
  if (!authorized(req)) return new Response("Unauthorized", { status: 401 });
  const result = await runDaily();
  console.info("[cron] daily:", JSON.stringify(result));
  return Response.json(result);
}

export const GET = handle;
export const POST = handle;
