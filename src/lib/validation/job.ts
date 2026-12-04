import { z } from "zod";

import { phoneSchema } from "./phone";

const emptyToUndefined = (v: unknown) =>
  v === "" || v === null || (typeof v === "number" && Number.isNaN(v)) ? undefined : v;

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Izaberite datum.");
const time = z.union([z.literal(""), z.string().regex(/^\d{2}:\d{2}$/, "Izaberite vreme.")]);
const amount = z.preprocess(
  emptyToUndefined,
  z
    .number({ error: "Unesite iznos u dinarima." })
    .int("Ceo broj dinara.")
    .min(0, "Iznos ne može biti negativan.")
    .max(5_000_000, "Iznos je prevelik.")
    .optional(),
);

/** Termin, vozilo, cena i napomena – menja se i za posao iz upita. */
export const jobPlanSchema = z.object({
  date,
  time,
  vehicleId: z.string(),
  driverId: z.string().optional().default(""),
  agreedAmount: amount,
  note: z.string().trim().max(1000),
});
export type JobPlanInput = z.input<typeof jobPlanSchema>;
export type JobPlanOutput = z.output<typeof jobPlanSchema>;

export const jobAddressSchema = z.object({
  kind: z.enum(["PICKUP", "STOP", "DROPOFF"]),
  address: z.string().trim().min(3, "Unesite adresu.").max(200),
});

/** Ručno dodat posao (F7): klijent iz liste ili nov, adrese, opis. */
export const manualJobSchema = jobPlanSchema
  .extend({
    customerId: z.string(),
    customerName: z.string().trim().max(80),
    customerPhone: z.string().trim().max(30),
    customerEmail: z.union([z.literal(""), z.email("Email nije ispravan.")]),
    title: z.string().trim().min(3, "Kratko opišite posao (npr. Selidba stana).").max(80),
    description: z.string().trim().max(2000),
    addresses: z.array(jobAddressSchema).min(1, "Unesite bar jednu adresu.").max(6),
  })
  .superRefine((d, ctx) => {
    if (d.customerId) return;
    if (d.customerName.length < 2) {
      ctx.addIssue({ code: "custom", path: ["customerName"], message: "Unesite ime klijenta." });
    }
    const phone = phoneSchema.safeParse(d.customerPhone);
    if (!phone.success) {
      ctx.addIssue({
        code: "custom",
        path: ["customerPhone"],
        message: phone.error.issues[0].message,
      });
    }
  });
export type ManualJobInput = z.input<typeof manualJobSchema>;
export type ManualJobOutput = z.output<typeof manualJobSchema>;

export const completeJobSchema = z.object({
  paidAmount: z.preprocess(
    emptyToUndefined,
    z.number({ error: "Unesite naplaćen iznos." }).int().min(0).max(5_000_000),
  ),
  paymentMethod: z.enum(["CASH", "BANK_TRANSFER", "OTHER"]),
});
export type CompleteJobInput = z.input<typeof completeJobSchema>;
export type CompleteJobOutput = z.output<typeof completeJobSchema>;

export const cancelJobSchema = z.object({
  reason: z.enum(["CLIENT_NO_SHOW", "CLIENT_LAST_MINUTE", "COMPANY", "CHANGED_AGREEMENT"]),
  note: z.string().trim().max(500),
});
export type CancelJobInput = z.input<typeof cancelJobSchema>;

export const customerNoteSchema = z.object({ note: z.string().trim().max(1000) });
