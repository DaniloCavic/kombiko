"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { formatRsd } from "@/lib/format";
import type { VehicleStatusKey } from "@/lib/vehicle-status";
import { createTopUpProforma } from "@/server/actions/billing";
import { setVehicleActive } from "@/server/actions/vehicle";

/** Dugmad uz status kombija: uključi/isključi ili doplata za neplaćen kombi. */
export function VehicleStatusActions({
  companyId,
  vehicleId,
  status,
  topUpRsd,
  topUpPending,
  canPay,
}: {
  companyId: string;
  vehicleId: string;
  status: VehicleStatusKey;
  /** Iznos doplate za jedan kombi do kraja perioda (null kad doplata nije moguća). */
  topUpRsd: number | null;
  topUpPending: boolean;
  /** Samo vlasnik izdaje predračun. */
  canPay: boolean;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();

  function toggle(active: boolean) {
    start(async () => {
      const r = await setVehicleActive(companyId, vehicleId, active);
      if (!r.ok) return void toast.error(r.error);
      toast.success(active ? "Kombi je uključen." : "Kombi je isključen.");
      router.refresh();
    });
  }

  function topUp() {
    start(async () => {
      const r = await createTopUpProforma(companyId, { vehicles: 1 });
      if (!r.ok) return void toast.error(r.error);
      toast.success("Predračun za doplatu je izdat. Kad uplata stigne, uključite kombi.");
      if (r.data) window.open(`/api/pdf/predracun/${r.data.id}`, "_blank");
      router.refresh();
    });
  }

  const payLink = (
    <Button asChild size="sm" variant="outline">
      <Link href="/panel/paket">
        {topUpPending ? "Doplata čeka uplatu" : "Doplati na stranici Paket"}
      </Link>
    </Button>
  );

  return (
    <div className="flex flex-wrap gap-2">
      {status === "OFF" ? (
        <Button size="sm" onClick={() => toggle(true)} disabled={pending}>
          Uključi
        </Button>
      ) : null}
      {status === "WAITING" ? (
        topUpPending || !canPay || topUpRsd === null ? (
          payLink
        ) : (
          <Button size="sm" onClick={topUp} disabled={pending}>
            Aktiviraj (doplata {formatRsd(topUpRsd)})
          </Button>
        )
      ) : null}
      {status === "UNPAID" ? payLink : null}
      {status === "PAID" || status === "TRIAL" || status === "UNPAID" ? (
        <Button size="sm" variant="ghost" onClick={() => toggle(false)} disabled={pending}>
          Isključi
        </Button>
      ) : null}
      {status === "EXPIRED" ? (
        <Button asChild size="sm" variant="outline">
          <Link href="/panel/paket">Produži paket</Link>
        </Button>
      ) : null}
    </div>
  );
}
