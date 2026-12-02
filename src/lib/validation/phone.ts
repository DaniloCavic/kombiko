import { z } from "zod";

/**
 * Pretvara broj telefona u jedinstven oblik (+381…), da bi se isti broj uvek isto čuvao
 * (bitno za TrialClaim i limit upita po telefonu).
 * Vraća null ako broj nije ispravan.
 *
 * Primeri: "064 123 4567" → "+381641234567", "011/123-456" → "+38111123456",
 *          "00381641234567" → "+381641234567".
 */
export function normalizePhone(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  const hasPlus = trimmed.startsWith("+");
  const digits = trimmed.replace(/\D/g, "");
  if (!digits) return null;

  let international: string;
  if (hasPlus) {
    international = digits;
  } else if (digits.startsWith("00")) {
    international = digits.slice(2);
  } else if (digits.startsWith("381")) {
    international = digits;
  } else if (digits.startsWith("0")) {
    international = `381${digits.slice(1)}`;
  } else {
    return null;
  }

  if (international.startsWith("381")) {
    // Srbija: nacionalni broj (bez 0) ima 8–10 cifara, i ne počinje nulom.
    const national = international.slice(3);
    if (!/^[1-9]\d{7,9}$/.test(national)) return null;
  } else if (!/^[1-9]\d{7,14}$/.test(international)) {
    return null;
  }

  return `+${international}`;
}

export const phoneSchema = z
  .string({ error: "Unesite broj telefona." })
  .trim()
  .min(1, "Unesite broj telefona.")
  .refine((value) => normalizePhone(value) !== null, {
    message: "Broj telefona nije ispravan. Primer: 064 123 4567",
  });
