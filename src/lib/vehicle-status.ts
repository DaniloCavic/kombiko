/** Status kombija na stranici Vozila (5B1+): da li je plaćen, čeka doplatu ili je isključen. */
import type { SubscriptionStatus } from "./plans";

export type VehicleStatusKey =
  | "PAID" // aktivan, u plaćenom paketu
  | "TRIAL" // aktivan u probnom periodu ili mirovanju (bez ograničenja broja)
  | "UNPAID" // aktivan, ali iznad broja plaćenih (ne može se slati ponuda dok se ne reši)
  | "WAITING" // neaktivan, nema slobodnog plaćenog mesta → doplata
  | "OFF" // neaktivan, može da se uključi bez doplate
  | "EXPIRED"; // paket istekao

type V = { id: string; isActive: boolean; createdAt: Date };

/**
 * Statusi kombija firme. Kad je aktivnih više nego plaćenih, „neplaćeni“ su najnoviji
 * (stari kombiji ostaju u paketu). Neaktivan kombi čeka doplatu samo ako nema slobodnog mesta.
 */
export function vehicleStatuses(
  vehicles: V[],
  sub: { status: SubscriptionStatus; limit: number | null },
): Record<string, VehicleStatusKey> {
  const out: Record<string, VehicleStatusKey> = {};
  const active = vehicles
    .filter((v) => v.isActive)
    .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  const free = sub.limit === null ? Infinity : sub.limit - active.length;
  active.forEach((v, i) => {
    out[v.id] =
      sub.status === "EXPIRED"
        ? "EXPIRED"
        : sub.limit === null
          ? "TRIAL"
          : i < sub.limit
            ? "PAID"
            : "UNPAID";
  });
  for (const v of vehicles) {
    if (!v.isActive) out[v.id] = sub.status !== "EXPIRED" && free <= 0 ? "WAITING" : "OFF";
  }
  return out;
}
