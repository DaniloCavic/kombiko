/**
 * Geografija (SPEC 7): udaljenost, predlog adresa (Photon) i dužina rute (OpenRouteService).
 * Mrežni pozivi su samo na serveru; čiste funkcije su ispod i imaju testove.
 */

import { toLatin } from "./translit";

export type LatLng = { lat: number; lng: number };

const EARTH_RADIUS_KM = 6371;

/** Vazdušna linija između dve tačke (km). */
export function haversineKm(a: LatLng, b: LatLng): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Procena rute kad ORS nije dostupan: zbir vazdušnih linija × 1,3 (SPEC 7). */
export function estimateRouteKm(points: LatLng[]): number {
  let sum = 0;
  for (let i = 1; i < points.length; i++) sum += haversineKm(points[i - 1], points[i]);
  return Math.round(sum * 1.3 * 10) / 10;
}

/** Da li su sve tačke unutar kruga grada („u gradu"). */
export function allWithinRadius(points: LatLng[], center: LatLng, radiusKm: number): boolean {
  return points.every((p) => haversineKm(p, center) <= radiusKm);
}

export type AddressSuggestion = { label: string; lat: number; lng: number };

export type PhotonFeature = {
  geometry: { coordinates: [number, number] };
  properties: {
    name?: string;
    street?: string;
    housenumber?: string;
    city?: string;
    town?: string;
    village?: string;
    district?: string;
    postcode?: string;
    countrycode?: string;
    type?: string;
  };
};

/** Kućni broj koji je klijent ukucao („Futoška 10“ → „10“, „Krunska 12a, Beograd“ → „12a“). */
export function typedHouseNumber(query: string): string | null {
  const m = query.split(",")[0].match(/\s(\d{1,4}[a-zA-Z]?)\s*$/);
  return m ? m[1] : null;
}

/**
 * Photon odgovor → čitljive adrese latinicom („Bulevar kralja Aleksandra 100, Beograd“).
 * Samo Srbija. Ako ulica u mapi nema kućni broj, zadržava se broj koji je klijent ukucao.
 * Kad je zadata tačka `near`, najbliži predlozi su prvi.
 */
export function formatPhotonFeatures(
  features: PhotonFeature[],
  opts: { typedNumber?: string | null; near?: LatLng } = {},
): AddressSuggestion[] {
  const seen = new Set<string>();
  const out: (AddressSuggestion & { d: number })[] = [];
  for (const f of features) {
    const p = f.properties;
    if (p.countrycode && p.countrycode !== "RS") continue;
    const street = p.street ?? (p.type === "street" ? p.name : undefined);
    const number = p.housenumber ?? (street ? opts.typedNumber : undefined);
    const streetPart = street ? [street, number].filter(Boolean).join(" ") : undefined;
    const main =
      streetPart && p.name && p.name !== street && p.type !== "street"
        ? `${p.name}, ${streetPart}`
        : (streetPart ?? p.name);
    const place = p.city ?? p.town ?? p.village ?? p.district;
    if (!main) continue;
    const label = toLatin(
      [main, place && place !== main ? place : undefined].filter(Boolean).join(", "),
    );
    if (seen.has(label)) continue;
    seen.add(label);
    const point = { lng: f.geometry.coordinates[0], lat: f.geometry.coordinates[1] };
    out.push({ label, ...point, d: opts.near ? haversineKm(opts.near, point) : 0 });
  }
  return out.sort((a, b) => a.d - b.d).map(({ label, lat, lng }) => ({ label, lat, lng }));
}

// Srbija (približno), da predlozi ne bi bili iz drugih zemalja.
export const SERBIA_BBOX = "18.8,42.2,23.1,46.2";
