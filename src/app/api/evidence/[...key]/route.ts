import { IMAGE_EXTENSIONS } from "@/lib/files";
import { db } from "@/lib/db";
import { getCurrentUser, staffMembers } from "@/lib/permissions";
import { readLocalObject, signedReadUrl } from "@/lib/storage";

export const dynamic = "force-dynamic";

const contentTypes = Object.fromEntries(Object.entries(IMAGE_EXTENSIONS).map(([t, e]) => [e, t]));

/**
 * Privatne slike (oštećenja, dokazi u sporovima). Admin vidi sve; član firme vidi samo slike
 * oštećenja iz ocena svoje firme. Dokaze iz sporova vidi samo admin.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ key: string[] }> }) {
  const user = await getCurrentUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  const key = (await params).key.join("/");
  if (!key.startsWith("private/evidence/") || key.includes(".."))
    return new Response("Not found", { status: 404 });

  if (user.role !== "ADMIN") {
    const allowed = await db.review.findFirst({
      where: { damagePhotoKeys: { has: key }, company: { members: staffMembers(user.id) } },
      select: { id: true },
    });
    if (!allowed) return new Response("Not found", { status: 404 });
  }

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
      "Content-Type": contentTypes[key.split(".").pop() ?? ""] ?? "application/octet-stream",
      "Cache-Control": "private, no-store",
    },
  });
}
