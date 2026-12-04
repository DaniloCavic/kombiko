import { db } from "@/lib/db";
import { IMAGE_EXTENSIONS } from "@/lib/files";
import { assignedDriver, getCurrentUser, staffMembers } from "@/lib/permissions";
import { readLocalObject, signedReadUrl } from "@/lib/storage";

export const dynamic = "force-dynamic";

const contentTypes = Object.fromEntries(Object.entries(IMAGE_EXTENSIONS).map(([t, e]) => [e, t]));

/** Slika upita za firmu: samo član firme kojoj je upit poslat (ili admin). */
export async function GET(_req: Request, { params }: { params: Promise<{ photoId: string }> }) {
  const user = await getCurrentUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  const { photoId } = await params;
  const photo = await db.requestPhoto.findFirst({
    where: {
      id: photoId,
      ...(user.role === "ADMIN"
        ? {}
        : {
            request: {
              OR: [
                { recipients: { some: { company: { members: staffMembers(user.id) } } } },
                // Vozač vidi slike upita za posao koji mu je dodeljen (stepenice, krupne stvari).
                { job: { driver: assignedDriver(user.id) } },
              ],
            },
          }),
    },
    select: { key: true },
  });
  if (!photo) return new Response("Not found", { status: 404 });

  const signed = await signedReadUrl(photo.key, 5 * 60);
  if (signed)
    return new Response(null, {
      status: 302,
      headers: { Location: signed, "Cache-Control": "private, no-store" },
    });
  const body = await readLocalObject(photo.key);
  if (!body) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(body), {
    headers: {
      "Content-Type": contentTypes[photo.key.split(".").pop() ?? ""] ?? "application/octet-stream",
      "Cache-Control": "private, no-store",
    },
  });
}
