import { z } from "zod";

const din = (label: string, max: number, min = 0) =>
  z.preprocess(
    (v) => (v === "" || (typeof v === "number" && Number.isNaN(v)) ? undefined : v),
    z
      .number({ error: `${label}: unesite iznos.` })
      .int(`${label}: ceo broj dinara.`)
      .min(min, `${label}: najmanje ${min}.`)
      .max(max, `${label}: najviše ${max.toLocaleString("sr-RS")}.`),
  );

/** Cenovnik (F5). Iznosi u dinarima, bez para. */
export const priceListSchema = z.object({
  baseCity: din("Polazna cena", 200_000, 500),
  perKm: din("Cena po km", 2_000),
  workerPerHour: din("Radnik po satu", 20_000),
  minPrice: din("Minimalna cena", 200_000, 500),
  perFloorNoLift: din("Doplata po spratu", 20_000),
  assemblyFee: din("Demontaža i montaža", 100_000),
  weekendPct: din("Vikend/noć", 100),
});
export type PriceListInput = z.input<typeof priceListSchema>;
export type PriceListOutput = z.output<typeof priceListSchema>;
