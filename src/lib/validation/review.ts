import { z } from "zod";

const draftId = z.string().regex(/^[A-Za-z0-9_-]{16,64}$/);
const keys = z.array(z.string().max(300)).max(5);

/** K7: ocena posla. */
export const reviewSchema = z
  .object({
    rating: z.number({ error: "Izaberite ocenu." }).int().min(1, "Izaberite ocenu.").max(5),
    comment: z.string().trim().max(1000),
    authorName: z.string().trim().min(2, "Unesite ime za prikaz.").max(40),
    damageReported: z.boolean(),
    /** „Da li je došao kombi BG-123-AB?“ – samo kad je posao imao kombi sa tablicama. */
    vehicleMatched: z.boolean().nullable().optional(),
    damageDescription: z.string().trim().max(1000),
    photoKeys: keys,
    draftId,
  })
  .superRefine((d, ctx) => {
    if (d.damageReported && d.damageDescription.length < 10) {
      ctx.addIssue({
        code: "custom",
        path: ["damageDescription"],
        message: "Opišite šta je oštećeno ili izgubljeno.",
      });
    }
  });
export type ReviewInput = z.input<typeof reviewSchema>;

/** K6: „Firma nije došla / otkazala u poslednji čas“. */
export const companyIncidentSchema = z.object({
  kind: z.enum(["COMPANY_NO_SHOW", "COMPANY_LATE_CANCEL"]),
  description: z.string().trim().min(10, "Opišite ukratko šta se desilo.").max(1000),
});
export type CompanyIncidentInput = z.input<typeof companyIncidentSchema>;

/** F7/A4: prigovor klijenta na „nije bio na adresi / otkazao u poslednji čas“. */
export const objectionSchema = z.object({
  explanation: z.string().trim().min(10, "Opišite šta se zapravo desilo.").max(2000),
  photoKeys: keys,
  draftId,
});
export type ObjectionInput = z.input<typeof objectionSchema>;

/** F12: jedan javni odgovor firme. */
export const replySchema = z.object({
  reply: z.string().trim().min(2, "Napišite odgovor.").max(1000),
});

/** F12: zahtev za uklanjanje ocene ili prijave. */
export const removalSchema = z.object({
  reason: z.enum(["fake", "offensive", "personal", "damage_untrue", "incident_untrue", "other"]),
  explanation: z.string().trim().min(10, "Obrazložite zahtev.").max(2000),
  photoKeys: keys,
  draftId,
});
export type RemovalInput = z.input<typeof removalSchema>;

/** A4: odluka admina. */
export const decisionSchema = z.object({
  decision: z.enum(["REMOVED", "KEPT"]),
  note: z.string().trim().min(5, "Napišite kratko obrazloženje.").max(1000),
});
