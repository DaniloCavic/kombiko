"use client";

import { Check } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { formatRsd, plural } from "@/lib/format";
import { BILLING_MONTHS, type PlanCode } from "@/lib/plans";
import { cn } from "@/lib/utils";
import { createProforma } from "@/server/actions/billing";

export type PlanOption = {
  code: PlanCode;
  name: string;
  pricePerVehicleRsd: number;
  perks: string[];
};

export function PlanPicker({
  companyId,
  plans,
  vehicles,
  defaultPlan,
}: {
  companyId: string;
  plans: PlanOption[];
  vehicles: number;
  defaultPlan: PlanCode;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [plan, setPlan] = useState<PlanCode>(defaultPlan);
  const [months, setMonths] = useState<number>(1);
  const billed = Math.max(1, vehicles);
  const selected = plans.find((p) => p.code === plan)!;
  const total = billed * selected.pricePerVehicleRsd * months;

  function issue() {
    start(async () => {
      const r = await createProforma(companyId, { planCode: plan, months });
      if (!r.ok) return void toast.error(r.error);
      toast.success("Predračun je izdat.");
      if (r.data) window.open(`/api/pdf/predracun/${r.data.id}`, "_blank");
      router.refresh();
    });
  }

  return (
    <div className="grid gap-4">
      <div className="grid gap-3 sm:grid-cols-2">
        {plans.map((p) => (
          <button
            key={p.code}
            type="button"
            onClick={() => setPlan(p.code)}
            aria-pressed={plan === p.code}
            className={cn(
              "bg-card grid gap-2 rounded-xl border-2 p-4 text-left",
              plan === p.code ? "border-brand" : "border-transparent ring-1 ring-black/10",
            )}
          >
            <span className="flex items-baseline justify-between gap-2">
              <span className="text-lg font-semibold">{p.name}</span>
              <span className="text-brand font-semibold">
                {formatRsd(p.pricePerVehicleRsd)}
                <span className="text-muted-foreground text-xs font-normal"> /kombi mesečno</span>
              </span>
            </span>
            <ul className="text-muted-foreground grid gap-1 text-sm">
              {p.perks.map((perk) => (
                <li key={perk} className="flex gap-1.5">
                  <Check className="text-brand mt-0.5 size-4 shrink-0" aria-hidden />
                  {perk}
                </li>
              ))}
            </ul>
          </button>
        ))}
      </div>

      <fieldset className="grid gap-2">
        <legend className="mb-1 text-sm font-medium">Period</legend>
        <div className="bg-muted grid grid-cols-4 gap-1 rounded-lg p-1">
          {BILLING_MONTHS.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMonths(m)}
              aria-pressed={months === m}
              className={cn(
                "rounded-md px-2 py-2 text-sm",
                months === m
                  ? "bg-background text-brand font-semibold shadow-sm"
                  : "text-muted-foreground",
              )}
            >
              {m} {plural(m, ["mesec", "meseca", "meseci"])}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="bg-brand-surface grid gap-1 rounded-lg p-3 text-sm">
        <p>
          {billed} {plural(billed, ["kombi", "kombija", "kombija"])} ×{" "}
          {formatRsd(selected.pricePerVehicleRsd)} × {months}{" "}
          {plural(months, ["mesec", "meseca", "meseci"])}
        </p>
        <p className="text-lg font-semibold">Ukupno: {formatRsd(total)}</p>
        <p className="text-muted-foreground text-xs">
          Računa se broj aktivnih vozila. Kombi dodat usred plaćenog perioda doplaćuje se samo do
          kraja perioda.
        </p>
      </div>

      <Button size="lg" onClick={issue} disabled={pending}>
        {pending ? "Izdajem…" : "Izdaj predračun"}
      </Button>
    </div>
  );
}
