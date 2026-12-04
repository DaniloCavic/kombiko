import { z } from "zod";

import { phoneSchema } from "./phone";

export const CONTACT_TOPICS = [
  { value: "client", label: "Pitanje klijenta" },
  { value: "company", label: "Firma / prevoznik" },
  { value: "complaint", label: "Prijava problema" },
  { value: "other", label: "Ostalo" },
] as const;

export const contactSchema = z.object({
  name: z.string().trim().min(2, "Unesite ime.").max(80, "Ime je predugačko."),
  email: z.email("Unesite ispravan email.").trim().max(120),
  phone: z.union([z.literal(""), phoneSchema]).optional(),
  topic: z.enum(["client", "company", "complaint", "other"]),
  message: z
    .string()
    .trim()
    .min(10, "Poruka je prekratka (najmanje 10 znakova).")
    .max(3000, "Poruka je predugačka (najviše 3000 znakova)."),
  turnstileToken: z.string().optional(),
});

export type ContactInput = z.input<typeof contactSchema>;
