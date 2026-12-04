import { z } from "zod";

import { formatPlate, plateKey } from "@/lib/plates";

const emptyToUndefined = (v: unknown) =>
  v === "" || v === null || (typeof v === "number" && Number.isNaN(v)) ? undefined : v;

const optionalMeters = (min: number, max: number, label: string, typical: string) =>
  z.preprocess(
    emptyToUndefined,
    z
      .number({ error: `${label}: unesite broj u metrima.` })
      .min(min, `${label} se unosi u metrima (${typical}).`)
      .max(max, `${label} se unosi u metrima (${typical}).`)
      .optional(),
  );

export const VEHICLE_BODY_TYPES = [
  { key: "VAN", label: "Furgon (zatvoren lim)", hint: "Master, Ducato, Sprinter…" },
  { key: "TARP", label: "Kamionet sa ceradom", hint: "Sanduk sa platnenim krovom" },
  { key: "OPEN", label: "Otvoreni kamionet", hint: "Sanduk bez krova" },
] as const;

/** cm iz baze → metri za formu (2 decimale). */
export const cmToM = (cm: number | null | undefined) => (cm ? Math.round(cm) / 100 : "");
/** metri iz forme → cm za bazu. */
export const mToCm = (m: number | undefined) => (m === undefined ? null : Math.round(m * 100));

export const VEHICLE_DOCUMENT_TYPES = [
  { key: "REGISTRATION", label: "Registracija" },
  { key: "INSPECTION", label: "Tehnički pregled" },
  { key: "INSURANCE", label: "Osiguranje" },
  { key: "OTHER", label: "Ostalo" },
] as const;

export const vehicleDocumentSchema = z
  .object({
    type: z.enum(["REGISTRATION", "INSPECTION", "INSURANCE", "OTHER"]),
    label: z.string().trim().max(60).optional(),
    expiresAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Unesite datum isteka."),
  })
  .refine((d) => d.type !== "OTHER" || (d.label && d.label.length > 0), {
    message: "Upišite naziv dokumenta.",
    path: ["label"],
  });

export const vehicleSchema = z.object({
  name: z.string().trim().min(2, "Unesite naziv vozila (npr. Renault Master L3H2).").max(80),
  plate: z
    .string()
    .trim()
    .min(1, "Unesite tablice (npr. BG 123-AB).")
    .max(15, "Tablice su predugačke.")
    .refine((v) => plateKey(v) !== null, "Tablice u obliku BG 123-AB.")
    .transform(formatPlate),
  payloadKg: z.preprocess(
    emptyToUndefined,
    z
      .number({ error: "Unesite nosivost u kg." })
      .int("Nosivost: ceo broj.")
      .min(100, "Nosivost kombija je obično 800–1.500 kg.")
      .max(10000, "Nosivost kombija je obično 800–1.500 kg."),
  ),
  volumeM3: z.preprocess(
    emptyToUndefined,
    z
      .number({ error: "Zapremina: unesite broj." })
      .min(1, "Zapremina kombija je obično 8–20 m³.")
      .max(60, "Zapremina kombija je obično 8–20 m³.")
      .optional(),
  ),
  // Dimenzije tovarnog prostora u metrima (u bazi se čuvaju u cm).
  lengthM: optionalMeters(0.5, 15, "Dužina", "obično 2,5–4,5 m"),
  widthM: optionalMeters(0.5, 3, "Širina", "obično 1,5–2 m"),
  heightM: optionalMeters(0.5, 4, "Visina", "obično 1,4–2,2 m"),
  bodyType: z.enum(["VAN", "TARP", "OPEN"]),
  hasLift: z.boolean(),
  isRefrigerated: z.boolean(),
  isActive: z.boolean(),
  photos: z.array(z.string().max(300)).max(6, "Najviše 6 slika vozila."),
  documents: z.array(vehicleDocumentSchema).max(10),
});
export type VehicleInput = z.input<typeof vehicleSchema>;
export type VehicleOutput = z.output<typeof vehicleSchema>;
