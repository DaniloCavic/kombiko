import { Plus, Truck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { db } from "@/lib/db";
import { publicFileUrl } from "@/lib/files";
import { formatDateOnly } from "@/lib/format";
import { requireActiveCompany } from "@/lib/permissions";

export const metadata: Metadata = { title: "Vozila" };

export default async function VehiclesPage() {
  const { company } = await requireActiveCompany("/panel/vozila");
  const vehicles = await db.vehicle.findMany({
    where: { companyId: company.companyId },
    orderBy: [{ isActive: "desc" }, { createdAt: "asc" }],
    include: { documents: { orderBy: { expiresAt: "asc" }, take: 1 } },
  });

  return (
    <div className="grid gap-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Vozila</h1>
        <Button asChild>
          <Link href="/panel/vozila/novo">
            <Plus /> Dodaj vozilo
          </Link>
        </Button>
      </div>

      {vehicles.length === 0 ? (
        <div className="bg-card rounded-xl border p-6 text-center">
          <Truck className="text-muted-foreground mx-auto size-8" aria-hidden />
          <p className="mt-2">Još nemate dodato vozilo.</p>
        </div>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {vehicles.map((v) => {
            const next = v.documents[0];
            return (
              <li key={v.id}>
                <Link
                  href={`/panel/vozila/${v.id}`}
                  className="bg-card hover:border-brand flex gap-3 rounded-xl border p-3"
                >
                  <div className="bg-muted size-20 shrink-0 overflow-hidden rounded-lg">
                    {v.photos[0] ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={publicFileUrl(v.photos[0])!}
                        alt=""
                        className="size-full object-cover"
                      />
                    ) : (
                      <Truck className="text-muted-foreground m-auto mt-6 size-8" aria-hidden />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-medium">{v.name}</p>
                      {!v.isActive ? <Badge variant="secondary">Neaktivno</Badge> : null}
                    </div>
                    <p className="text-muted-foreground text-sm">
                      {v.payloadKg.toLocaleString("sr-RS")} kg
                      {v.volumeM3 ? ` · ${v.volumeM3.toLocaleString("sr-RS")} m³` : ""}
                      {v.plate ? ` · ${v.plate}` : ""}
                    </p>
                    {next ? (
                      <p className="text-muted-foreground text-sm">
                        Prvi rok: {formatDateOnly(next.expiresAt)}
                      </p>
                    ) : null}
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
