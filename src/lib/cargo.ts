/** Osobine tereta i sposobnosti firme (SPEC 14). */

export const CAPABILITIES = [
  {
    key: "heavy",
    label: "Teške stvari",
    hint: "klavir, sef, preko 100 kg – oprema i dovoljno radnika",
  },
  {
    key: "covered",
    label: "Zatvoren kombi ili cerada",
    hint: "za stvari osetljive na kišu i toplotu",
  },
  { key: "refrigerated", label: "Hladnjača", hint: "kvarljivo i hlađeno" },
  { key: "flammable", label: "Zapaljivo / gasne boce", hint: "samo uz ADR dozvolu ili dogovor" },
] as const;

export type CapabilityKey = (typeof CAPABILITIES)[number]["key"];
export const CAPABILITY_KEYS = CAPABILITIES.map((c) => c.key) as readonly CapabilityKey[];

export const CARGO_ATTRIBUTES = [
  { key: "fragile", label: "Lomljivo" },
  { key: "valuable", label: "Dragoceno" },
  { key: "heavy", label: "Teško (preko 100 kg)", requires: "heavy" },
  { key: "bulky", label: "Glomazno / ne rasklapa se" },
  { key: "upright", label: "Mora uspravno" },
  { key: "liquid", label: "Tečnost / može da iscuri" },
  { key: "moisture", label: "Osetljivo na vlagu i kišu", requires: "covered" },
  { key: "temperature", label: "Osetljivo na toplotu ili hladnoću", requires: "covered" },
  { key: "perishable", label: "Kvarljivo / mora hlađeno", requires: "refrigerated" },
  { key: "plants", label: "Biljke" },
  { key: "flammable", label: "Zapaljivo / gasne boce", requires: "flammable" },
  { key: "other", label: "Ostalo / posebno" },
] as const satisfies readonly { key: string; label: string; requires?: CapabilityKey }[];

export type CargoAttributeKey = (typeof CARGO_ATTRIBUTES)[number]["key"];

/** Sposobnosti koje firma mora da ima da bi prevezla stvari sa ovim osobinama. */
export function requiredCapabilities(attributes: readonly string[]): CapabilityKey[] {
  const needed = new Set<CapabilityKey>();
  for (const attr of CARGO_ATTRIBUTES) {
    if ("requires" in attr && attributes.includes(attr.key)) needed.add(attr.requires);
  }
  return [...needed];
}

export function canCarry(capabilities: readonly string[], attributes: readonly string[]): boolean {
  return requiredCapabilities(attributes).every((c) => capabilities.includes(c));
}

/** Predlog sposobnosti iz opreme vozila (firma potvrđuje u profilu). */
export function suggestCapabilities(
  vehicles: {
    isActive?: boolean;
    bodyType: "VAN" | "TARP" | "OPEN";
    isRefrigerated: boolean;
    hasLift?: boolean;
  }[],
): CapabilityKey[] {
  const active = vehicles.filter((v) => v.isActive !== false);
  const out = new Set<CapabilityKey>();
  if (active.some((v) => v.bodyType !== "OPEN" || v.isRefrigerated)) out.add("covered");
  if (active.some((v) => v.isRefrigerated)) out.add("refrigerated");
  return [...out];
}

export function capabilityLabel(key: string): string {
  return CAPABILITIES.find((c) => c.key === key)?.label ?? key;
}
