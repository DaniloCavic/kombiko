import { z } from "zod";

import { MAX_WINDOW_DAYS } from "@/lib/return-trips";

const dateStr = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Izaberite datum.");
const optInt = (min: number, max: number, msg: string) =>
  z.preprocess(
    (v) => (v === "" || v === null || (typeof v === "number" && Number.isNaN(v)) ? null : v),
    z.number({ error: msg }).int(msg).min(min, msg).max(max, msg).nullable(),
  );

const place = (label: string) =>
  z.object({
    name: z.string().trim().min(2, `Unesite ${label}.`).max(120),
    lat: z
      .number({ error: `Izaberite ${label} sa liste.` })
      .min(41)
      .max(47),
    lng: z
      .number({ error: `Izaberite ${label} sa liste.` })
      .min(18)
      .max(24),
  });

/** Prazna tura (F14). Ista šema u formi i na serveru. */
export const returnTripSchema = z
  .object({
    from: place("polazište"),
    to: place("odredište"),
    departFrom: dateStr,
    departTo: dateStr,
    timeFrom: z
      .string()
      .regex(/^([01]\d|2[0-3]):[0-5]\d$/)
      .or(z.literal("")),
    vehicleId: z.uuid().nullable(),
    freeSpace: z.enum(["FULL", "PARTIAL"]),
    freeVolumeM3: z.preprocess(
      (v) => (v === "" || v === null || (typeof v === "number" && Number.isNaN(v)) ? null : v),
      z
        .number({ error: "Unesite m³." })
        .min(0.5, "Najmanje 0,5 m³.")
        .max(60, "Najviše 60 m³.")
        .nullable(),
    ),
    maxDetourKm: z.preprocess(
      (v) => (typeof v === "string" ? Number(v) : v),
      z.number().int().min(5, "Odstupanje: 5–100 km.").max(100, "Odstupanje: 5–100 km."),
    ),
    priceType: z.enum(["FIXED", "DISCOUNT"]),
    fixedPrice: optInt(500, 1_000_000, "Cena: od 500 din."),
    discountPct: optInt(5, 90, "Popust: 5–90%."),
    note: z.string().trim().max(500, "Napomena: najviše 500 znakova."),
  })
  .refine((d) => d.departTo >= d.departFrom, {
    message: "Kraj ne može biti pre početka.",
    path: ["departTo"],
  })
  .refine(
    (d) => (Date.parse(d.departTo) - Date.parse(d.departFrom)) / 86_400_000 <= MAX_WINDOW_DAYS,
    { message: `Prozor polaska je najviše ${MAX_WINDOW_DAYS} dana.`, path: ["departTo"] },
  )
  .refine((d) => d.priceType !== "FIXED" || d.fixedPrice !== null, {
    message: "Unesite cenu ture.",
    path: ["fixedPrice"],
  })
  .refine((d) => d.priceType !== "DISCOUNT" || d.discountPct !== null, {
    message: "Unesite popust.",
    path: ["discountPct"],
  })
  .refine((d) => d.freeSpace !== "PARTIAL" || d.freeVolumeM3 !== null, {
    message: "Koliko je m³ slobodno?",
    path: ["freeVolumeM3"],
  });

export type ReturnTripInput = z.input<typeof returnTripSchema>;
export type ReturnTripOutput = z.output<typeof returnTripSchema>;
