import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

/** Railway health check: aplikacija radi i baza odgovara. */
export async function GET() {
  try {
    await db.$queryRaw`SELECT 1`;
    return Response.json({ status: "ok", db: "ok", time: new Date().toISOString() });
  } catch {
    return Response.json({ status: "error", db: "unreachable" }, { status: 503 });
  }
}
