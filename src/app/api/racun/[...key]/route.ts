import { IMAGE_EXTENSIONS } from "@/lib/files";
import { db } from "@/lib/db";
import { getCurrentUser, staffMembers } from "@/lib/permissions";
import { readLocalObject, signedReadUrl } from "@/lib/storage";

export const dynamic = "force-dynamic";

const contentTypes = Object.fromEntries(Object.entries(IMAGE_EXTENSIONS).map(([t, e]) => [e, t]));

/** Slika računa uz trošak (F9): vide je samo vlasnik i dispečer te firme. */
export async function GET(_req: Request, { params }: { params: Promise<{ key: string[] }> }) {
  const user = await getCurrentUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  const key = (await params).key.join("/");
  const match =
    /^private\/companies\/([0-9a-f-]{36})\/receipts\/[A-Za-z0-9_-]+\.(jpg|png|webp)$/.exec(key);
  if (!match) return new Response("Not found", { status: 404 });
  const member = await db.company.findFirst({
    where: { id: match[1], members: staffMembers(user.id) },
    select: { id: true },
  });
  if (!member) return new Response("Not found", { status: 404 });

  const signed = await signedReadUrl(key, 5 * 60);
  if (signed)
    return new Response(null, {
      status: 302,
      headers: { Location: signed, "Cache-Control": "private, no-store" },
    });
  const body = await readLocalObject(key);
  if (!body) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(body), {
    headers: {
      "Content-Type": contentTypes[match[2]] ?? "application/octet-stream",
      "Cache-Control": "private, no-store",
    },
  });
}
