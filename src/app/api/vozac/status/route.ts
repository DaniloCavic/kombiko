import { db } from "@/lib/db";
import { resolveDriver } from "@/lib/permissions";

export const dynamic = "force-dynamic";

/**
 * Vozačev ekran proverava (na 30 s) da li je neko pokušao da ga otvori sa drugog uređaja,
 * i da li je vozački ekran (vlasnik koji vozi) u međuvremenu preuzet na drugom uređaju.
 */
export async function GET() {
  const r = await resolveDriver();
  if (!r.ok) {
    return Response.json({ busy: r.reason === "busy", signedOut: r.reason !== "busy" });
  }
  const at = r.ctx.ownerMode
    ? (
        await db.companyMember.findUnique({
          where: { id: r.ctx.memberId },
          select: { driverModeBlockedAt: true },
        })
      )?.driverModeBlockedAt
    : (await db.user.findUnique({ where: { id: r.ctx.user.id }, select: { loginBlockedAt: true } }))
        ?.loginBlockedAt;
  return Response.json({ loginBlockedAt: at?.toISOString() ?? null });
}
