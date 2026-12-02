import { z } from "zod";

const emptyToUndefined = (v: unknown) =>
  v === "" || v === null || (typeof v === "number" && Number.isNaN(v)) ? undefined : v;

const optionalInt = (min: number, max: number, label: string) =>
  z.preprocess(
    emptyToUndefined,
    z
      .number({ error: `${label}: unesite broj.` })
      .int(`${label}: ceo broj.`)
      .min(min, `${label}: najmanje ${min}.`)
      .max(max, `${label}: najviše ${max}.`)
      .optional(),
  );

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
    .max(15)
    .transform((v) => (v === "" ? null : v.toUpperCase())),
  payloadKg: z.preprocess(
    emptyToUndefined,
    z
      .number({ error: "Unesite nosivost u kg." })
      .int("Nosivost: ceo broj.")
      .min(100, "Nosivost: najmanje 100 kg.")
      .max(10000, "Nosivost: najviše 10.000 kg."),
  ),
  volumeM3: z.preprocess(
    emptyToUndefined,
    z.number({ error: "Zapremina: unesite broj." }).min(0.5).max(80).optional(),
  ),
  lengthCm: optionalInt(50, 1500, "Dužina"),
  widthCm: optionalInt(50, 300, "Širina"),
  heightCm: optionalInt(50, 400, "Visina"),
  hasLift: z.boolean(),
  isRefrigerated: z.boolean(),
  hasTarp: z.boolean(),
  isActive: z.boolean(),
  photos: z.array(z.string().max(300)).max(6, "Najviše 6 slika vozila."),
  documents: z.array(vehicleDocumentSchema).max(10),
});
export type VehicleInput = z.input<typeof vehicleSchema>;
export type VehicleOutput = z.output<typeof vehicleSchema>;
