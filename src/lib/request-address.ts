/**
 * Opis adrese iz upita za firmu (panel, stranica upita, PDF). Prizemlje nema lift ni stepenište;
 * vrsta stepeništa se navodi samo kad se nosi uz stepenice (bez lifta, u stan/kuću, sprat > 0).
 */
export type AddressDetailInput = {
  floor: number;
  hasElevator: boolean;
  stairsType: "STANDARD" | "NARROW" | "SPIRAL" | "OUTSIDE" | null;
  handover: "CURB" | "DOOR";
  vanAccess: "YES" | "LIMITED" | "NO";
  parkingDistanceM?: number | null;
};

export const STAIRS_LABELS = {
  STANDARD: "obično",
  NARROW: "usko",
  SPIRAL: "spiralno/strmo",
  OUTSIDE: "spoljno",
} as const;
export const HANDOVER_LABELS = { CURB: "ispred zgrade", DOOR: "u stanu / kući" } as const;
export const VAN_ACCESS_LABELS = {
  YES: "ima prilaz kombijem",
  LIMITED: "ograničen prilaz",
  NO: "nema prilaza kombijem",
} as const;

/** Da li se pita / prikazuje vrsta stepeništa (ista logika kao u formi i ceni). */
export function needsStairs(a: Pick<AddressDetailInput, "floor" | "hasElevator" | "handover">) {
  return a.floor > 0 && !a.hasElevator && a.handover === "DOOR";
}

export function addressDetailParts(a: AddressDetailInput): string[] {
  const parts: string[] = [];
  if (a.floor === 0) parts.push("prizemlje");
  else {
    const floor = `${a.floor}. sprat`;
    if (a.hasElevator) parts.push(`${floor}, lift`);
    else if (needsStairs(a) && a.stairsType)
      parts.push(`${floor}, bez lifta (${STAIRS_LABELS[a.stairsType]} stepenište)`);
    else parts.push(`${floor}, bez lifta`);
  }
  parts.push(HANDOVER_LABELS[a.handover]);
  parts.push(VAN_ACCESS_LABELS[a.vanAccess]);
  if (a.parkingDistanceM) parts.push(`parking ${a.parkingDistanceM} m`);
  return parts;
}
