import { db } from "@/lib/db";
import { IMAGE_EXTENSIONS } from "@/lib/files";
import { readLocalObject, signedReadUrl } from "@/lib/storage";

export const dynamic = "force-dynamic";

const contentTypes = Object.fromEntries(Object.entries(IMAGE_EXTENSIONS).map(([t, e]) => [e, t]));

/**
 * Privatna slika upita za klijenta (link sa tokenom). Firme će slike gledati preko
 * provere prava u panelu (Sprint 3). Uvek kratkotrajan presigned link.
 */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ token: string; photoId: string }> },
) {
  const { token, photoId } = await params;
  const photo = await db.requestPhoto.findFirst({
    where: { id: photoId, request: { publicToken: token } },
    select: { key: true },
  });
  if (!photo) return new Response("Not found", { status: 404 });

  const signed = await signedReadUrl(photo.key, 5 * 60);
  if (signed) {
    return new Response(null, {
      status: 302,
      headers: { Location: signed, "Cache-Control": "private, no-store" },
    });
  }
  const body = await readLocalObject(photo.key);
  if (!body) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(body), {
    headers: {
      "Content-Type": contentTypes[photo.key.split(".").pop() ?? ""] ?? "application/octet-stream",
      "Cache-Control": "private, no-store",
    },
  });
}
