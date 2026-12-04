"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatRsd, plural } from "@/lib/format";
import { topUpRsd } from "@/lib/plans";
import { createTopUpProforma } from "@/server/actions/billing";

/** Doplata za dodatne kombije do kraja plaćenog perioda. */
export function TopUp({
  companyId,
  pricePerVehicleRsd,
  days,
  defaultVehicles,
}: {
  companyId: string;
  pricePerVehicleRsd: number;
  days: number;
  defaultVehicles: number;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [count, setCount] = useState(String(defaultVehicles));
  const n = Math.max(0, Math.floor(Number(count) || 0));
  const total = topUpRsd(n, pricePerVehicleRsd, days);

  function issue() {
    start(async () => {
      const r = await createTopUpProforma(companyId, { vehicles: n });
      if (!r.ok) return void toast.error(r.fieldErrors?.vehicles ?? r.error);
      toast.success("Predračun za doplatu je izdat.");
      if (r.data) window.open(`/api/pdf/predracun/${r.data.id}`, "_blank");
      router.refresh();
    });
  }

  return (
    <div className="grid gap-3">
      <label className="flex flex-wrap items-center gap-2 text-sm">
        Broj dodatnih kombija
        <Input
          type="number"
          min={1}
          max={50}
          value={count}
          onChange={(e) => setCount(e.target.value)}
          className="w-20"
        />
      </label>
      <p className="bg-muted rounded-lg p-3 text-sm">
        {n} {plural(n, ["kombi", "kombija", "kombija"])} × {formatRsd(pricePerVehicleRsd)} × {days}/
        30 dana = <b className="text-base">{formatRsd(total)}</b>
      </p>
      <Button onClick={issue} disabled={pending || n < 1} className="sm:w-fit">
        Izdaj predračun za doplatu
      </Button>
    </div>
  );
}
