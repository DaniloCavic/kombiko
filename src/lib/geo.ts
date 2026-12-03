/**
 * Geografija (SPEC 7): udaljenost, predlog adresa (Photon) i dužina rute (OpenRouteService).
 * Mrežni pozivi su samo na serveru; čiste funkcije su ispod i imaju testove.
 */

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

type PhotonFeature = {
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
  };
};

/** Photon odgovor → čitljive adrese („Bulevar kralja Aleksandra 100, Beograd"). */
export function formatPhotonFeatures(features: PhotonFeature[]): AddressSuggestion[] {
  const seen = new Set<string>();
  const out: AddressSuggestion[] = [];
  for (const f of features) {
    const p = f.properties;
    const streetPart = p.street ? [p.street, p.housenumber].filter(Boolean).join(" ") : undefined;
    const main =
      streetPart && p.name && p.name !== p.street
        ? `${p.name}, ${streetPart}`
        : (streetPart ?? p.name);
    const place = p.city ?? p.town ?? p.village ?? p.district;
    if (!main) continue;
    const label = [main, place && place !== main ? place : undefined].filter(Boolean).join(", ");
    if (seen.has(label)) continue;
    seen.add(label);
    out.push({ label, lng: f.geometry.coordinates[0], lat: f.geometry.coordinates[1] });
  }
  return out;
}

// Srbija (približno), da predlozi ne bi bili iz drugih zemalja.
export const SERBIA_BBOX = "18.8,42.2,23.1,46.2";
