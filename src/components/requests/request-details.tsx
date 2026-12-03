import { capabilityLabel, CARGO_ATTRIBUTES, requiredCapabilities } from "@/lib/cargo";
import { formatRsd } from "@/lib/format";
import { itemLabel } from "@/lib/items";

const handoverLabel = { CURB: "ispred zgrade", DOOR: "u stanu" } as const;
const stairsLabel = {
  STANDARD: "obično",
  NARROW: "usko",
  SPIRAL: "spiralno/strmo",
  OUTSIDE: "spoljno",
} as const;
const accessLabel = {
  YES: "ima prilaz kombijem",
  LIMITED: "ograničen prilaz",
  NO: "nema prilaza kombijem",
} as const;
const kindLabel = { PICKUP: "Preuzimanje", STOP: "Usputna", DROPOFF: "Dostava" } as const;

export type RequestItem = { key: string; qty: number; attributes?: string[]; note?: string | null };

export type RequestDetailsData = {
  items: unknown;
  description: string | null;
  valuablesNote: string | null;
  workers: number;
  needsAssembly: boolean;
  needsPacking: boolean;
  note: string | null;
  distanceKm: number | null;
  distanceIsEstimate: boolean;
  addresses: {
    id: string;
    kind: keyof typeof kindLabel;
    address: string;
    floor: number;
    hasElevator: boolean;
    stairsType: keyof typeof stairsLabel | null;
    handover: keyof typeof handoverLabel;
    vanAccess: keyof typeof accessLabel;
    accessNote: string | null;
    parkingDistanceM: number | null;
  }[];
  photos: { id: string; note: string | null }[];
};

export function requestItems(items: unknown): RequestItem[] {
  return Array.isArray(items) ? (items as RequestItem[]) : [];
}

/** Adrese, stvari i slike upita – isto za klijenta (/upit/[token]) i firmu (/panel/upiti/[id]). */
export function RequestDetails({
  request,
  photoUrl,
}: {
  request: RequestDetailsData;
  photoUrl: (photoId: string) => string;
}) {
  const items = requestItems(request.items);
  const needs = requiredCapabilities(items.flatMap((i) => i.attributes ?? []));

  return (
    <>
      <section className="bg-card grid gap-3 rounded-xl border p-4 text-sm">
        <h2 className="font-semibold">Adrese</h2>
        <ol className="grid gap-2">
          {request.addresses.map((a) => (
            <li key={a.id}>
              <b>{kindLabel[a.kind]}:</b> {a.address}
              <div className="text-muted-foreground">
                {a.floor === 0 ? "prizemlje" : `${a.floor}. sprat`},{" "}
                {a.hasElevator ? "lift" : "bez lifta"}
                {a.stairsType ? ` (${stairsLabel[a.stairsType]} stepenište)` : ""},{" "}
                {handoverLabel[a.handover]}, {accessLabel[a.vanAccess]}
                {a.parkingDistanceM ? `, parking ${a.parkingDistanceM} m` : ""}
                {a.accessNote ? ` – „${a.accessNote}“` : ""}
              </div>
            </li>
          ))}
        </ol>
        {request.distanceKm ? (
          <p className="text-muted-foreground">
            Ruta: {request.distanceKm.toLocaleString("sr-RS")} km
            {request.distanceIsEstimate ? " (procena)" : ""}
          </p>
        ) : null}
      </section>

      <section className="bg-card grid gap-2 rounded-xl border p-4 text-sm">
        <h2 className="font-semibold">Šta se prevozi</h2>
        {items.length ? (
          <ul className="grid gap-1">
            {items.map((i, idx) => (
              <li key={idx}>
                {itemLabel(i.key)} ×{i.qty}
                {i.attributes?.length
                  ? ` – ${i.attributes.map((k) => CARGO_ATTRIBUTES.find((c) => c.key === k)?.label ?? k).join(", ")}`
                  : ""}
                {i.note ? <span className="text-muted-foreground"> („{i.note}“)</span> : null}
              </li>
            ))}
          </ul>
        ) : null}
        {request.description ? (
          <p className="text-muted-foreground">{request.description}</p>
        ) : null}
        {request.valuablesNote ? (
          <p className="text-muted-foreground">Dragoceno: {request.valuablesNote}</p>
        ) : null}
        <p className="text-muted-foreground">
          {request.workers} {request.workers === 1 ? "radnik" : "radnika"}
          {request.needsAssembly ? " · demontaža i montaža" : ""}
          {request.needsPacking ? " · pakovanje" : ""}
        </p>
        {needs.length ? (
          <p className="text-muted-foreground">Potrebno: {needs.map(capabilityLabel).join(", ")}</p>
        ) : null}
        {request.note ? <p>Napomena: {request.note}</p> : null}
        {request.photos.length ? (
          <ul className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-5">
            {request.photos.map((p) => (
              <li key={p.id}>
                <a href={photoUrl(p.id)} target="_blank" rel="noreferrer">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={photoUrl(p.id)}
                    alt={p.note ?? "Slika uz upit"}
                    className="aspect-square w-full rounded-md object-cover"
                  />
                </a>
                {p.note ? <p className="text-muted-foreground mt-1 text-xs">{p.note}</p> : null}
              </li>
            ))}
          </ul>
        ) : null}
      </section>
    </>
  );
}

export function estimateText(min: number | null, max: number | null): string | null {
  return min && max ? `${formatRsd(min)} – ${formatRsd(max)}` : null;
}
