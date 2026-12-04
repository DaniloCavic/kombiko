import { z } from "zod";

import { PASSWORD_MIN_LENGTH } from "./auth";
import { phoneSchema } from "./phone";

export const driverPasswordSchema = z
  .string()
  .min(PASSWORD_MIN_LENGTH, `Lozinka mora imati bar ${PASSWORD_MIN_LENGTH} znakova.`)
  .max(128, "Lozinka može imati najviše 128 znakova.");

/** Vlasnik pravi nalog vozača (5B1): pun profil, početnu lozinku kaže vozaču usmeno. */
export const driverCreateSchema = z.object({
  name: z.string().trim().min(3, "Unesite ime i prezime.").max(100, "Ime je predugačko."),
  email: z
    .string()
    .trim()
    .min(1, "Unesite email vozača.")
    .pipe(z.email("Email adresa nije ispravna.")),
  phone: phoneSchema,
  password: driverPasswordSchema,
});
export type DriverCreateInput = z.input<typeof driverCreateSchema>;

export const driverUpdateSchema = z.object({
  name: z.string().trim().min(3, "Unesite ime i prezime.").max(100, "Ime je predugačko."),
  phone: phoneSchema,
});
export type DriverUpdateInput = z.input<typeof driverUpdateSchema>;
