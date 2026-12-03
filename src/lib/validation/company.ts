import { z } from "zod";

import { CAPABILITY_KEYS } from "@/lib/cargo";
import { WEEKDAYS } from "@/lib/working-hours";

import { signUpObject } from "./auth";
import { phoneSchema } from "./phone";

const optionalDigits = (length: number, label: string) =>
  z
    .string()
    .trim()
    .transform((v) => v.replace(/\s/g, ""))
    .refine((v) => v === "" || new RegExp(`^\\d{${length}}$`).test(v), {
      message: `${label} ima ${length} cifara.`,
    })
    .transform((v) => (v === "" ? null : v));

export const companyNameSchema = z
  .string()
  .trim()
  .min(2, "Unesite naziv firme.")
  .max(100, "Naziv je predugačak.");

export const pibSchema = optionalDigits(9, "PIB");
export const mbSchema = optionalDigits(8, "Matični broj");

const companyFields = {
  companyName: companyNameSchema,
  cityId: z.uuid("Izaberite grad."),
  pib: pibSchema,
  mb: mbSchema,
};

/** Registracija vlasnika i firme u jednom koraku (F1). */
export const companyRegistrationSchema = signUpObject
  .extend(companyFields)
  .refine((d) => d.password === d.passwordConfirm, {
    message: "Lozinke se ne poklapaju.",
    path: ["passwordConfirm"],
  });
export type CompanyRegistrationInput = z.input<typeof companyRegistrationSchema>;

/** Nova firma za postojećeg korisnika (vlasnik sa više firmi). */
export const newCompanySchema = z.object({
  ...companyFields,
  phone: phoneSchema,
});
export type NewCompanyInput = z.input<typeof newCompanySchema>;

const timeSchema = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Vreme u obliku 08:00.");
const dayHoursSchema = z
  .object({ open: z.boolean(), from: timeSchema, to: timeSchema })
  .refine((d) => !d.open || d.from < d.to, {
    message: "Kraj mora biti posle početka.",
    path: ["to"],
  });

export const workingHoursSchema = z.object(
  Object.fromEntries(WEEKDAYS.map(({ key }) => [key, dayHoursSchema])) as Record<
    (typeof WEEKDAYS)[number]["key"],
    typeof dayHoursSchema
  >,
);

const keySchema = z.string().max(300);

/** Onboarding korak 1 i deo profila: logo, naslovna, opis, radno vreme. */
export const companyBasicsSchema = z.object({
  logoKey: keySchema.nullable(),
  coverKey: keySchema.nullable(),
  description: z
    .string()
    .trim()
    .min(20, "Napišite bar jednu-dve rečenice o firmi (najmanje 20 znakova).")
    .max(2000, "Opis može imati najviše 2.000 znakova."),
  workingHours: workingHoursSchema,
});
export type CompanyBasicsInput = z.input<typeof companyBasicsSchema>;

/** Onboarding korak 2 i deo profila: usluge, koliko daleko idete, vikend, šta prevozimo. */
export const RADIUS_VALUES = [30, 50, 100, 200] as const;

export const companyServicesSchema = z.object({
  serviceIds: z.array(z.uuid()).min(1, "Izaberite bar jednu uslugu."),
  otherServices: z.string().trim().max(300, "Najviše 300 znakova."),
  // null = cela Srbija
  serviceRadiusKm: z.union([
    z.literal(30),
    z.literal(50),
    z.literal(100),
    z.literal(200),
    z.null(),
  ]),
  worksWeekends: z.boolean(),
  cargoCapabilities: z.array(z.enum(CAPABILITY_KEYS as [string, ...string[]])),
});
export type CompanyServicesInput = z.input<typeof companyServicesSchema>;

/** Profil: kontakt i podaci firme. */
export const companyContactSchema = z.object({
  name: companyNameSchema,
  phone: phoneSchema,
  extraPhones: z.array(phoneSchema).max(3, "Najviše 3 dodatna broja."),
  email: z.string().trim().pipe(z.email("Email adresa nije ispravna.")),
  cityId: z.uuid("Izaberite grad."),
  pib: pibSchema,
  mb: mbSchema,
});
export type CompanyContactInput = z.input<typeof companyContactSchema>;

export const companyGallerySchema = z.object({
  gallery: z.array(keySchema).max(30, "Najviše 30 slika."),
});
