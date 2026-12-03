import { randomBytes } from "node:crypto";

import { z } from "zod";

import { detectImageType, IMAGE_EXTENSIONS, MAX_UPLOAD_BYTES } from "@/lib/files";
import { clientIp, createRateLimiter } from "@/lib/rate-limit";
import { putObject } from "@/lib/storage";

export const dynamic = "force-dynamic";

// Klijent nema nalog, pa je limit po IP adresi: 10 slika po upitu, nekoliko upita na sat.
const limiter = createRateLimiter({ windowMs: 60 * 60 * 1000, max: 40 });

const draftSchema = z.string().regex(/^[A-Za-z0-9_-]{16,64}$/);

function error(message: string, status: number) {
  return Response.json({ error: message }, { status });
}

/** Slike upita (K4): privatni deo bucket-a, ključ vezan za nacrt upita. */
export async function POST(request: Request) {
  if (!limiter.check(clientIp(request.headers)).ok) {
    return error("Previše slika. Sačekajte malo pa pokušajte ponovo.", 429);
  }
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return error("Neispravan zahtev.", 400);
  }
  const draftId = draftSchema.safeParse(form.get("draftId"));
  if (!draftId.success) return error("Neispravan zahtev.", 400);

  const file = form.get("file");
  if (!(file instanceof File)) return error("Izaberite sliku.", 400);
  if (file.size > MAX_UPLOAD_BYTES) return error("Slika je veća od 8 MB.", 413);

  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = detectImageType(bytes);
  if (!type) return error("Dozvoljene su samo slike JPG, PNG i WEBP.", 415);

  // „evidence“: slike oštećenja i dokazi u sporovima (vide ih samo firma i/ili admin).
  const folder =
    form.get("purpose") === "evidence" ? "private/evidence" : "private/requests/drafts";
  const key = `${folder}/${draftId.data}/${randomBytes(12).toString("base64url")}.${IMAGE_EXTENSIONS[type]}`;
  try {
    await putObject(key, Buffer.from(bytes), type);
  } catch (e) {
    console.error("[upload/request] Čuvanje slike nije uspelo:", e);
    return error("Slika nije sačuvana. Pokušajte ponovo.", 500);
  }
  return Response.json({ key });
}
