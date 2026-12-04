import { z } from "zod";

import { BILLING_MONTHS } from "@/lib/plans";

export const proformaSchema = z.object({
  planCode: z.enum(["BASIC", "PRO"], { error: "Izaberite paket." }),
  months: z
    .number()
    .refine((m) => (BILLING_MONTHS as readonly number[]).includes(m), "Izaberite period."),
});
export type ProformaInput = z.infer<typeof proformaSchema>;

export const topUpSchema = z.object({
  vehicles: z
    .number({ error: "Unesite broj kombija." })
    .int()
    .min(1, "Najmanje 1 kombi.")
    .max(50, "Najviše 50 kombija."),
});
export type TopUpInput = z.infer<typeof topUpSchema>;

export const extendSchema = z.object({
  days: z.number().int().min(1, "Najmanje 1 dan.").max(366, "Najviše 366 dana."),
  note: z.string().trim().max(300).optional().default(""),
});

export const paymentAccountSchema = z.object({
  recipientName: z.string().trim().min(2, "Upišite primaoca.").max(70),
  recipientAddress: z.string().trim().min(2, "Upišite adresu.").max(70),
  accountNumber: z
    .string()
    .trim()
    .regex(/^\d{3}-\d{1,13}-\d{2}$/, "Račun u obliku 160-0000000000000-00."),
  pib: z.string().trim().max(9).optional().default(""),
  mb: z.string().trim().max(8).optional().default(""),
});
export type PaymentAccountInput = z.infer<typeof paymentAccountSchema>;
