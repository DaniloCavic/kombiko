import type { z } from "zod";

export type ActionResult<T = undefined> =
  | { ok: true; data?: T }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

export const GENERIC_ERROR = "Došlo je do greške. Pokušajte ponovo.";
export const INVALID_INPUT = "Proverite označena polja.";

/** Zod greške → { "polje.podpolje": "poruka" } za prikaz uz polja. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const path = issue.path.join(".");
    if (!out[path]) out[path] = issue.message;
  }
  return out;
}

export function invalid(error: z.ZodError): ActionResult<never> {
  return { ok: false, error: INVALID_INPUT, fieldErrors: fieldErrors(error) };
}
