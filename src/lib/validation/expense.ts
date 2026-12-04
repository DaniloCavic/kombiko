import { z } from "zod";

import { EXPENSE_CATEGORY_KEYS } from "@/lib/expenses";

/** Trošak (F9). Iznos u dinarima, bez para. */
export const expenseSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Izaberite datum."),
  category: z.enum(EXPENSE_CATEGORY_KEYS, { error: "Izaberite kategoriju." }),
  amount: z.preprocess(
    (v) => (v === "" || (typeof v === "number" && Number.isNaN(v)) ? undefined : v),
    z
      .number({ error: "Unesite iznos." })
      .int("Iznos u celim dinarima.")
      .min(1, "Iznos mora biti veći od 0.")
      .max(10_000_000, "Iznos je prevelik."),
  ),
  vehicleId: z.uuid().nullable(),
  memberId: z.uuid().nullable(),
  note: z.string().trim().max(300, "Napomena: najviše 300 znakova."),
  receiptKey: z.string().max(300).nullable(),
});

export type ExpenseInput = z.input<typeof expenseSchema>;
export type ExpenseOutput = z.output<typeof expenseSchema>;
