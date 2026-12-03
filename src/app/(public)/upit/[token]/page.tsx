import { CircleCheck, Clock } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { capabilityLabel, CARGO_ATTRIBUTES, requiredCapabilities } from "@/lib/cargo";
import { db } from "@/lib/db";
import { formatDateOnly, formatRsd } from "@/lib/format";
import { itemLabel } from "@/lib/items";

export const metadata: Metadata = { title: "Vaš upit", robots: { index: false, follow: false } };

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

type Item = { key: string; qty: number; attributes?: string[]; note?: string | null };

/** K6 (početna verzija): status i detalji upita. Ponude i telefoni firmi dolaze u Sprintu 3. */
export default async function RequestStatusPage({
  params,
  searchParams,
}: PageProps<"/upit/[token]">) {
  const { token } = await params;
  const { poslato } = await searchParams;
  const request = await db.request.findUnique({
    where: { publicToken: token },
    include: {
      serviceType: { select: { name: true } },
      city: { select: { name: true } },
      addresses: { orderBy: { position: "asc" } },
      photos: { orderBy: { position: "asc" }, select: { id: true, note: true } },
    },
  });
  if (!request) notFound();
  const target = request.targetCompanyId
    ? await db.company.findUnique({
        where: { id: request.targetCompanyId },
        select: { name: true },
      })
    : null;
  const items = (request.items as Item[] | null) ?? [];
  const needs = requiredCapabilities(items.flatMap((i) => i.attributes ?? []));

  return (
    <div className="mx-auto grid max-w-2xl gap-6 px-4 py-8">
      {poslato ? (
        <div className="border-brand-accent/50 bg-brand-accent/10 flex gap-3 rounded-xl border p-4">
          <CircleCheck className="text-brand-accent size-6 shrink-0" aria-hidden />
          <div>
            <h1 className="text-xl font-bold">Upit je poslat</h1>
            <p className="text-sm">
              Poslali smo vam email sa linkom do ove stranice. Ponude firmi stižu na{" "}
              {request.customerEmail}.
            </p>
          </div>
        </div>
      ) : (
        <h1 className="text-2xl font-bold">Vaš upit</h1>
      )}

      <section className="bg-card grid gap-2 rounded-xl border p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-semibold">
            {request.serviceType.name} · {request.city.name}
          </h2>
          <span className="bg-muted inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium">
            <Clock className="size-3" aria-hidden /> Primljen
          </span>
        </div>
        <p className="text-muted-foreground text-sm">
          {formatDateOnly(request.date)}{" "}
          {request.flexible ? "(fleksibilno vreme)" : `u ${request.timeFrom}`}
          {target ? ` · samo za firmu ${target.name}` : " · do 3 firme u gradu"}
        </p>
        {request.estimateMin && request.estimateMax ? (
          <p className="text-lg font-semibold">
            Okvirno {formatRsd(request.estimateMin)} – {formatRsd(request.estimateMax)}
          </p>
        ) : null}
        <p className="text-muted-foreground text-sm">
          Firme pregledaju upit i šalju ponude. Čim stigne prva, javljamo vam emailom; ponude ćete
          videti i ovde.
        </p>
      </section>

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
        <p className="text-muted-foreground">
          {request.workers} {request.workers === 1 ? "radnik" : "radnika"}
          {request.needsAssembly ? " · demontaža i montaža" : ""}
          {request.needsPacking ? " · pakovanje" : ""}
        </p>
        {needs.length ? (
          <p className="text-muted-foreground">Potrebno: {needs.map(capabilityLabel).join(", ")}</p>
        ) : null}
        {request.photos.length ? (
          <ul className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-5">
            {request.photos.map((p) => (
              <li key={p.id}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`/api/request-photo/${token}/${p.id}`}
                  alt={p.note ?? "Slika uz upit"}
                  className="aspect-square w-full rounded-md object-cover"
                />
              </li>
            ))}
          </ul>
        ) : null}
      </section>
    </div>
  );
}
