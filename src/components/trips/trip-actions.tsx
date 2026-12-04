"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { cancelReturnTrip, reopenReturnTrip } from "@/server/actions/return-trip";

/** Otkaži / Otvori ponovo (F14). */
export function TripActions({
  companyId,
  tripId,
  canCancel,
  canReopen,
}: {
  companyId: string;
  tripId: string;
  canCancel: boolean;
  canReopen: boolean;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, success: string) =>
    start(async () => {
      const r = await fn();
      if (!r.ok) return void toast.error(r.error ?? "Greška.");
      toast.success(success);
      router.refresh();
    });
  return (
    <div className="flex flex-wrap gap-2">
      {canReopen ? (
        <Button
          size="sm"
          disabled={pending}
          onClick={() => run(() => reopenReturnTrip(companyId, tripId), "Tura je ponovo otvorena.")}
        >
          Otvori ponovo
        </Button>
      ) : null}
      {canCancel ? (
        <Button
          size="sm"
          variant="outline"
          disabled={pending}
          onClick={() => {
            if (confirm("Otkazati turu? Neće se više videti klijentima."))
              run(() => cancelReturnTrip(companyId, tripId), "Tura je otkazana.");
          }}
        >
          Otkaži turu
        </Button>
      ) : null}
    </div>
  );
}
