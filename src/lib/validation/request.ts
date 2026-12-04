import { z } from "zod";

import { CARGO_ATTRIBUTES } from "@/lib/cargo";
import { ITEM_KEYS, PHOTO_CATEGORIES } from "@/lib/items";

import { phoneSchema } from "./phone";

/** Upit klijenta (K4). Ista šema u formi (po koracima) i na serveru. */

export const MAX_RECIPIENTS_DEFAULT = 3;
export const MAX_PHOTOS = 10;
export const MAX_STOPS = 2;

const cargoKeys = CARGO_ATTRIBUTES.map((a) => a.key) as [string, ...string[]];
const photoCategories = PHOTO_CATEGORIES.map((c) => c.key) as [string, ...string[]];

const int = (min: number, max: number, message: string) =>
  z.preprocess(
    (v) => (v === "" || (typeof v === "number" && Number.isNaN(v)) ? undefined : v),
    z.number({ error: message }).int(message).min(min, message).max(max, message),
  );

export const requestAddressSchema = z
  .object({
    kind: z.enum(["PICKUP", "DROPOFF", "STOP"]),
    address: z.string().trim().min(3, "Unesite adresu.").max(200),
    lat: z.number().min(40).max(48).nullable(),
    lng: z.number().min(17).max(25).nullable(),
    floor: int(-2, 40, "Sprat: broj od -2 do 40 (prizemlje je 0)."),
    hasElevator: z.boolean(),
    handover: z.enum(["CURB", "DOOR"]),
    stairsType: z.enum(["STANDARD", "NARROW", "SPIRAL", "OUTSIDE"]).nullable(),
    vanAccess: z.enum(["YES", "LIMITED", "NO"]),
    parkingDistanceM: z.preprocess(
      (v) => (v === "" || v === null || (typeof v === "number" && Number.isNaN(v)) ? null : v),
      z.number().int().min(0, "Udaljenost: 0–500 m.").max(500, "Udaljenost: 0–500 m.").nullable(),
    ),
    accessNote: z.string().trim().max(200).optional(),
  })
  .refine((a) => a.hasElevator || a.handover === "CURB" || a.floor <= 0 || a.stairsType !== null, {
    message: "Izaberite kakvo je stepenište.",
    path: ["stairsType"],
  });

export const requestItemSchema = z
  .object({
    key: z.enum(ITEM_KEYS),
    qty: int(1, 200, "Količina: 1–200."),
    attributes: z.array(z.enum(cargoKeys)).max(cargoKeys.length),
    note: z.string().trim().max(200, "Napomena: najviše 200 znakova.").optional(),
  })
  .refine((i) => !i.attributes.includes("other") || (i.note && i.note.length >= 3), {
    message: "Uz „Ostalo / posebno“ napišite šta je posebno.",
    path: ["note"],
  })
  .refine(
    (i) =>
      !(i.attributes.includes("valuable") || i.attributes.includes("flammable")) ||
      (i.note && i.note.length >= 3),
    { message: "Ukratko opišite (dragoceno ili zapaljivo).", path: ["note"] },
  );

export const requestPhotoSchema = z.object({
  key: z.string().max(300),
  category: z.enum(photoCategories),
  note: z.string().trim().max(200).optional(),
});

/** Korak 1 */
export const stepServiceSchema = z
  .object({
    serviceTypeId: z.uuid("Izaberite uslugu."),
    cityId: z.uuid("Izaberite grad."),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Izaberite datum."),
    timeFrom: z
      .string()
      .regex(/^([01]\d|2[0-3]):[0-5]\d$/)
      .or(z.literal("")),
    flexible: z.boolean(),
  })
  .refine((d) => d.flexible || d.timeFrom !== "", {
    message: "Izaberite vreme ili označite „Fleksibilno“.",
    path: ["timeFrom"],
  });

/** Korak 2 */
export const stepAddressesSchema = z.object({
  addresses: z
    .array(requestAddressSchema)
    .min(2, "Unesite adresu preuzimanja i dostave.")
    .max(2 + MAX_STOPS)
    .refine(
      (list) =>
        list[0]?.kind === "PICKUP" &&
        list[list.length - 1]?.kind === "DROPOFF" &&
        list.slice(1, -1).every((a) => a.kind === "STOP"),
      "Redosled adresa nije ispravan.",
    ),
});

/** Korak 3 */
export const stepItemsSchema = z
  .object({
    description: z.string().trim().max(1000, "Opis: najviše 1.000 znakova."),
    items: z.array(requestItemSchema).max(40),
    valuablesNote: z.string().trim().max(500),
    photos: z.array(requestPhotoSchema).max(MAX_PHOTOS, `Najviše ${MAX_PHOTOS} slika.`),
  })
  .refine((d) => d.items.length > 0 || d.description.length >= 10, {
    message: "Izaberite stvari ili ukratko opišite šta se prevozi.",
    path: ["items"],
  });

/** Korak 4 */
export const stepExtrasSchema = z.object({
  workers: int(0, 4, "Radnici: 0–4."),
  needsAssembly: z.boolean(),
  needsPacking: z.boolean(),
});

/** Korak 5 */
export const stepContactSchema = z.object({
  customerName: z.string().trim().min(2, "Unesite ime.").max(80),
  customerPhone: phoneSchema,
  customerEmail: z.string().trim().pipe(z.email("Email adresa nije ispravna.")),
  note: z.string().trim().max(1000),
  consent: z.literal(true, {
    error: "Potrebna je saglasnost sa uslovima i politikom privatnosti.",
  }),
});

/** Korak 6 */
export const stepRecipientsSchema = z.object({
  targetCompanySlug: z.string().max(80).nullable(),
  /** Firme izabrane u pretrazi („Dodaj u upit“); prazno = sve firme u blizini. */
  selectedCompanySlugs: z.array(z.string().max(80)).max(10),
  /** Upit za praznu turu (F14): ide samo firmi te ture. */
  returnTripId: z.uuid().nullable(),
});

export const requestSchema = z
  .object({
    ...stepServiceSchema.shape,
    ...stepAddressesSchema.shape,
    ...stepItemsSchema.shape,
    ...stepExtrasSchema.shape,
    ...stepContactSchema.shape,
    ...stepRecipientsSchema.shape,
    draftId: z.string().regex(/^[A-Za-z0-9_-]{16,64}$/),
    turnstileToken: z.string().max(4096),
  })
  .superRefine((d, ctx) => {
    for (const r of [stepServiceSchema, stepItemsSchema]) {
      const res = r.safeParse(d);
      if (!res.success)
        for (const issue of res.error.issues) ctx.addIssue({ ...issue, code: "custom" });
    }
  });

export type RequestInput = z.input<typeof requestSchema>;
export type RequestOutput = z.output<typeof requestSchema>;

/** Ključ slike pripada ovom nacrtu upita (sprečava podmetanje tuđih slika). */
/** Slike oštećenja i dokazi (K7, F12): `private/evidence/<nacrt>/…`. */
export function isEvidenceKey(key: string, draftId: string): boolean {
  return key.startsWith(`private/evidence/${draftId}/`) && !key.includes("..");
}

export function isDraftPhotoKey(key: string, draftId: string): boolean {
  return key.startsWith(`private/requests/drafts/${draftId}/`) && !key.includes("..");
}
