import { IMAGE_EXTENSIONS } from "@/lib/files";
import { isSafeKey, readLocalObject, signedReadUrl } from "@/lib/storage";

export const dynamic = "force-dynamic";

const contentTypes = Object.fromEntries(
  Object.entries(IMAGE_EXTENSIONS).map(([type, ext]) => [ext, type]),
);

/** Javni fajlovi (logo, galerija, vozila). Privatni (`private/…`) se ovde nikad ne služe. */
export async function GET(_request: Request, { params }: { params: Promise<{ key: string[] }> }) {
  const key = (await params).key.join("/");
  if (!key.startsWith("public/") || !isSafeKey(key)) {
    return new Response("Not found", { status: 404 });
  }

  const signed = await signedReadUrl(key, 60 * 60);
  if (signed) {
    return new Response(null, {
      status: 302,
      headers: { Location: signed, "Cache-Control": "public, max-age=3000" },
    });
  }

  const body = await readLocalObject(key);
  if (!body) return new Response("Not found", { status: 404 });
  const ext = key.split(".").pop() ?? "";
  return new Response(new Uint8Array(body), {
    headers: {
      "Content-Type": contentTypes[ext] ?? "application/octet-stream",
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
