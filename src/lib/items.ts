/** Brzi izbor stvari u upitu (K4, korak 3). Neke stvari same dobijaju osobine tereta (SPEC 14). */
import type { CargoAttributeKey } from "./cargo";

export const ITEMS = [
  { key: "krevet", label: "Krevet" },
  { key: "ormar", label: "Ormar", auto: ["bulky"] },
  { key: "frizider", label: "Frižider", auto: ["upright"] },
  { key: "zamrzivac", label: "Zamrzivač", auto: ["upright"] },
  { key: "ves-masina", label: "Veš mašina", auto: ["upright"] },
  { key: "sporet", label: "Šporet" },
  { key: "kauc", label: "Kauč", auto: ["bulky"] },
  { key: "sto", label: "Sto" },
  { key: "stolice", label: "Stolice" },
  { key: "tv", label: "Televizor", auto: ["fragile"] },
  { key: "ogledalo", label: "Ogledalo / staklo", auto: ["fragile"] },
  { key: "klavir", label: "Klavir", auto: ["heavy"] },
  { key: "sef", label: "Sef", auto: ["heavy"] },
  { key: "kutije", label: "Kutije" },
  { key: "ostalo", label: "Ostalo", auto: ["other"] },
] as const satisfies readonly { key: string; label: string; auto?: readonly CargoAttributeKey[] }[];

export type ItemKey = (typeof ITEMS)[number]["key"];
export const ITEM_KEYS = ITEMS.map((i) => i.key) as [ItemKey, ...ItemKey[]];

export function itemLabel(key: string): string {
  return ITEMS.find((i) => i.key === key)?.label ?? key;
}

export function autoAttributes(key: string): CargoAttributeKey[] {
  const item = ITEMS.find((i) => i.key === key);
  return item && "auto" in item ? [...item.auto] : [];
}

/** Šta da klijent slika (K4: uputstvo u formi). */
export const PHOTO_CATEGORIES = [
  { key: "ACCESS", label: "Prilaz i ulaz" },
  { key: "STAIRS", label: "Stepenište" },
  { key: "LARGE_ITEM", label: "Krupne stvari" },
  { key: "FRAGILE", label: "Lomljive ili dragocene stvari" },
  { key: "OTHER", label: "Ostalo" },
] as const;
export type PhotoCategoryKey = (typeof PHOTO_CATEGORIES)[number]["key"];

/** Šta se ne prevozi preko Kombika (SPEC 14). */
export const PROHIBITED_ITEMS =
  "eksplozivi i pirotehnika, oružje i municija, otrovne, korozivne i radioaktivne materije, droge i druge nelegalne stvari, žive životinje";
