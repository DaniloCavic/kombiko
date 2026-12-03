/**
 * Izbor firmi za upit (SPEC 7). Čista funkcija – podaci dolaze iz baze, odluka je ovde.
 *
 * Firma ulazi ako: pokriva preuzimanje ili dostavu svojim krugom, nudi uslugu, ima sve sposobnosti
 * koje teret traži (SPEC 14) i ima bar jedno aktivno vozilo. (Status firme i pretplate se proveravaju
 * u upitu u bazu.)
 * Redosled: prvo firme sa sedištem blizu preuzimanja (do 30 km), pa prednost (Pro i probni period),
 * pa ocena, pa brzina odgovora; firma koja je u poslednja 24 h dobila ≥ 5 upita ide na kraj (rotacija).
 */
import { coversAny } from "./coverage";
import { haversineKm, type LatLng } from "./geo";

export type MatchCandidate = {
  id: string;
  base: LatLng;
  radiusKm: number | null;
  serviceIds: string[];
  capabilities: string[];
  hasActiveVehicle: boolean;
  priority: boolean;
  ratingAvg: number;
  ratingCount: number;
  recentRequests24h: number;
  avgResponseMinutes: number | null;
};

export type MatchRequest = {
  points: LatLng[];
  serviceTypeId: string;
  requiredCapabilities: string[];
};

export const ROTATION_LIMIT = 5;
/** Firma sa sedištem bliže od ovoga (od prve adrese) je „lokalna" i ide ispred udaljenih. */
export const LOCAL_KM = 30;

export function eligible(c: MatchCandidate, r: MatchRequest): boolean {
  return (
    c.hasActiveVehicle &&
    c.serviceIds.includes(r.serviceTypeId) &&
    r.requiredCapabilities.every((cap) => c.capabilities.includes(cap)) &&
    coversAny({ base: c.base, radiusKm: c.radiusKm }, r.points)
  );
}

function compare(a: MatchCandidate, b: MatchCandidate, origin: LatLng | undefined): number {
  const rotated =
    Number(a.recentRequests24h >= ROTATION_LIMIT) - Number(b.recentRequests24h >= ROTATION_LIMIT);
  if (rotated) return rotated;
  if (origin) {
    const far = (c: MatchCandidate) => Number(haversineKm(c.base, origin) > LOCAL_KM);
    if (far(a) !== far(b)) return far(a) - far(b);
  }
  if (a.priority !== b.priority) return a.priority ? -1 : 1;
  // Firma bez ocena se rangira kao 4,0 – da nove firme dobiju šansu, ali ispod odlično ocenjenih.
  const score = (c: MatchCandidate) => (c.ratingCount > 0 ? c.ratingAvg : 4);
  if (score(b) !== score(a)) return score(b) - score(a);
  const resp = (c: MatchCandidate) => c.avgResponseMinutes ?? Number.POSITIVE_INFINITY;
  if (resp(a) !== resp(b)) return resp(a) - resp(b);
  return a.id.localeCompare(b.id);
}

export function selectRecipients(
  candidates: MatchCandidate[],
  request: MatchRequest,
  max: number,
): string[] {
  return candidates
    .filter((c) => eligible(c, request))
    .sort((a, b) => compare(a, b, request.points[0]))
    .slice(0, Math.max(0, max))
    .map((c) => c.id);
}
