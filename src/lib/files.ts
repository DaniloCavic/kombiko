/** Pomoćne funkcije za fajlove koje mogu da koriste i klijent i server. */

export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

/** URL javnog fajla iz bucket-a. `PUBLIC_FILES_URL` omogućava CDN kasnije. */
export function publicFileUrl(key: string | null | undefined): string | null {
  if (!key) return null;
  const base = process.env.NEXT_PUBLIC_FILES_URL;
  return base ? `${base.replace(/\/$/, "")}/${key}` : `/api/files/${key}`;
}

/** Prepoznaje sliku po prvim bajtovima (ne veruje se ekstenziji ni Content-Type zaglavlju). */
export function detectImageType(bytes: Uint8Array): (typeof ALLOWED_IMAGE_TYPES)[number] | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff)
    return "image/jpeg";
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  )
    return "image/png";
  if (
    bytes.length >= 12 &&
    String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
    String.fromCharCode(...bytes.slice(8, 12)) === "WEBP"
  )
    return "image/webp";
  return null;
}

export const IMAGE_EXTENSIONS: Record<(typeof ALLOWED_IMAGE_TYPES)[number], string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

/** Ključ pripada javnim fajlovima date firme (sprečava podmetanje tuđih slika). */
export function isCompanyPublicKey(key: string, companyId: string): boolean {
  return key.startsWith(`public/companies/${companyId}/`) && !key.includes("..");
}

/** Slika računa (trošak) – privatno, vide je samo članovi firme. */
export function isCompanyReceiptKey(key: string, companyId: string): boolean {
  return key.startsWith(`private/companies/${companyId}/receipts/`) && !key.includes("..");
}

/** Link za privatnu sliku računa (proverava prava na serveru). */
export function receiptUrl(key: string): string {
  return `/api/racun/${key}`;
}
