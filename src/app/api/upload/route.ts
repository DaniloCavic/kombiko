import { randomBytes } from "node:crypto";

import { z } from "zod";

import {
  ALLOWED_IMAGE_TYPES,
  detectImageType,
  IMAGE_EXTENSIONS,
  MAX_UPLOAD_BYTES,
  publicFileUrl,
  receiptUrl,
} from "@/lib/files";
import { getCompanyAccess, getCurrentUser } from "@/lib/permissions";
import { createRateLimiter } from "@/lib/rate-limit";
import { putObject } from "@/lib/storage";

export const dynamic = "force-dynamic";

const limiter = createRateLimiter({ windowMs: 10 * 60 * 1000, max: 120 });

const fieldsSchema = z.object({
  companyId: z.uuid(),
  purpose: z.enum(["logo", "cover", "gallery", "vehicle", "receipt"]),
});

function error(message: string, status: number) {
  return Response.json({ error: message }, { status });
}

/**
 * Upload slike firme. Telefon smanjuje sliku pre slanja (max 1920 px), server proverava
 * prava, veličinu i stvarni tip fajla, pa je čuva u javnom delu bucket-a.
 */
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return error("Prijavite se ponovo.", 401);
  if (!limiter.check(user.id).ok) return error("Previše otpremanja. Sačekajte malo.", 429);

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return error("Neispravan zahtev.", 400);
  }

  const fields = fieldsSchema.safeParse({
    companyId: form.get("companyId"),
    purpose: form.get("purpose"),
  });
  if (!fields.success) return error("Neispravan zahtev.", 400);

  const access = await getCompanyAccess(user, fields.data.companyId);
  if (!access) return error("Nemate pristup ovoj firmi.", 403);

  const file = form.get("file");
  if (!(file instanceof File)) return error("Izaberite sliku.", 400);
  if (file.size > MAX_UPLOAD_BYTES) return error("Slika je veća od 8 MB.", 413);

  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = detectImageType(bytes);
  if (!type || !ALLOWED_IMAGE_TYPES.includes(type)) {
    return error("Dozvoljene su samo slike JPG, PNG i WEBP.", 415);
  }

  const name = `${randomBytes(12).toString("base64url")}.${IMAGE_EXTENSIONS[type]}`;
  // Računi (troškovi) su privatni: vide ih samo članovi firme preko /api/racun.
  const receipt = fields.data.purpose === "receipt";
  if (receipt && access === "ADMIN") return error("Nemate pristup ovoj firmi.", 403);
  const key = receipt
    ? `private/companies/${fields.data.companyId}/receipts/${name}`
    : `public/companies/${fields.data.companyId}/${fields.data.purpose}/${name}`;
  try {
    await putObject(key, Buffer.from(bytes), type);
  } catch (e) {
    console.error("[upload] Čuvanje slike nije uspelo:", e);
    return error("Slika nije sačuvana. Pokušajte ponovo.", 500);
  }

  return Response.json({ key, url: receipt ? receiptUrl(key) : publicFileUrl(key) });
}
