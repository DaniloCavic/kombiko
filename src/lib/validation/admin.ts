import { z } from "zod";

const num = (label: string, min: number, max: number, int = true) =>
  z.preprocess(
    (v) => (v === "" || (typeof v === "number" && Number.isNaN(v)) ? undefined : v),
    (int
      ? z.number({ error: `${label}: unesite broj.` }).int(`${label}: ceo broj.`)
      : z.number({ error: `${label}: unesite broj.` })
    )
      .min(min, `${label}: od ${min} do ${max}.`)
      .max(max, `${label}: od ${min} do ${max}.`),
  );

/** A5: podešavanja platforme (tabela Setting). */
export const settingsSchema = z.object({
  maxRecipientsPerRequest: num("Broj firmi po upitu", 1, 20),
  trialDays: num("Probni period", 0, 90),
  graceDays: num("Grace period", 0, 30),
  clientNoShowLimit: num("Blokada broja posle", 1, 10),
  stairsFactorNarrow: num("Usko stepenište", 1, 3, false),
  stairsFactorSpiral: num("Spiralno stepenište", 1, 3, false),
});
export type SettingsInput = z.input<typeof settingsSchema>;
export const SETTING_KEYS = Object.keys(settingsSchema.shape) as (keyof SettingsInput)[];

export const citySchema = z.object({
  name: z.string().trim().min(2, "Unesite naziv grada.").max(60),
  lat: num("Geografska širina", 41, 47, false),
  lng: num("Geografska dužina", 18, 24, false),
  radiusKm: num("Krug grada", 1, 60, false),
  isActive: z.boolean(),
  isPilot: z.boolean(),
});
export type CityInput = z.input<typeof citySchema>;

export const serviceSchema = z.object({
  name: z.string().trim().min(2, "Unesite naziv usluge.").max(60),
  sortOrder: num("Redosled", 0, 999),
  isActive: z.boolean(),
});
export type ServiceInput = z.input<typeof serviceSchema>;
