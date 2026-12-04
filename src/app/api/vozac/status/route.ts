import { db } from "@/lib/db";
import { requireDriver } from "@/lib/permissions";

export const dynamic = "force-dynamic";

/** Vozačev ekran proverava da li je neko pokušao da se prijavi sa drugog uređaja. */
export async function GET() {
  const d = await requireDriver();
  const user = await db.user.findUnique({
    where: { id: d.user.id },
    select: { loginBlockedAt: true },
  });
  return Response.json({ loginBlockedAt: user?.loginBlockedAt?.toISOString() ?? null });
}
