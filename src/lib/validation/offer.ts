import { z } from "zod";

/** Ponuda firme (F6). Iznos u dinarima, „važi do“ najkasnije datum prevoza. */
export const offerSchema = z.object({
  amount: z.preprocess(
    (v) => (v === "" || (typeof v === "number" && Number.isNaN(v)) ? undefined : v),
    z
      .number({ error: "Unesite iznos u dinarima." })
      .int("Iznos: ceo broj dinara.")
      .min(500, "Iznos: najmanje 500 din.")
      .max(2_000_000, "Iznos je prevelik."),
  ),
  includes: z.string().trim().min(3, "Napišite šta je uključeno u cenu.").max(500),
  validUntil: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Izaberite datum."),
  note: z.string().trim().max(1000),
});
export type OfferInput = z.input<typeof offerSchema>;
export type OfferOutput = z.output<typeof offerSchema>;

export const DECLINE_REASONS = [
  "Nemamo slobodan termin",
  "Predaleko je",
  "Nemamo odgovarajuće vozilo",
  "Ne radimo ovu vrstu posla",
  "Drugo",
] as const;

export const declineSchema = z.object({
  reason: z.enum(DECLINE_REASONS),
  note: z.string().trim().max(300),
});
export type DeclineInput = z.input<typeof declineSchema>;
