"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { FormError, FormField } from "@/components/forms/form-field";
import { applyServerErrors } from "@/components/forms/server-errors";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatRsd } from "@/lib/format";
import {
  calculatePrice,
  estimateHours,
  floorsWithoutLift,
  type PriceList,
  priceRange,
  SAMPLE_JOB,
} from "@/lib/pricing";
import {
  type PriceListInput,
  type PriceListOutput,
  priceListSchema,
} from "@/lib/validation/price-list";
import { savePriceList } from "@/server/actions/price-list";

export const DEFAULT_PRICE_LIST: PriceListInput = {
  baseCity: 3500,
  perKm: 75,
  workerPerHour: 1100,
  minPrice: 4000,
  perFloorNoLift: 300,
  assemblyFee: 2000,
  weekendPct: 20,
};

const FIELDS: { name: keyof PriceListInput; label: string; hint: string; suffix: string }[] = [
  {
    name: "baseCity",
    label: "Polazna cena u gradu",
    hint: "Izlazak kombija u okviru grada",
    suffix: "din",
  },
  {
    name: "perKm",
    label: "Cena po km van grada",
    hint: "Za deo puta izvan grada",
    suffix: "din/km",
  },
  { name: "workerPerHour", label: "Radnik po satu", hint: "Po jednom radniku", suffix: "din/h" },
  { name: "minPrice", label: "Minimalna cena", hint: "Najmanje što naplaćujete", suffix: "din" },
  {
    name: "perFloorNoLift",
    label: "Doplata po spratu bez lifta",
    hint: "Kad se nosi do stana",
    suffix: "din",
  },
  { name: "assemblyFee", label: "Demontaža i montaža", hint: "Paušal po poslu", suffix: "din" },
  {
    name: "weekendPct",
    label: "Vikend i noć",
    hint: "Doplata subotom, nedeljom, pre 7 i posle 21 h",
    suffix: "%",
  },
];

function toNumbers(v: Partial<Record<keyof PriceListInput, unknown>>): PriceList | null {
  const out: Record<string, number> = {};
  for (const f of FIELDS) {
    const n = Number(v[f.name]);
    if (v[f.name] === "" || !Number.isFinite(n)) return null;
    out[f.name] = n;
  }
  return out as PriceList;
}

export function PriceListForm({
  companyId,
  initial,
  onboarding,
  onSaved,
}: {
  companyId: string;
  initial: PriceListInput;
  onboarding?: boolean;
  onSaved?: () => void;
}) {
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<PriceListInput, unknown, PriceListOutput>({
    resolver: zodResolver(priceListSchema),
    defaultValues: initial,
  });
  const watched = useWatch({ control });
  const pl = toNumbers(watched);

  async function onSubmit(values: PriceListOutput) {
    setFormError(null);
    const result = await savePriceList(companyId, values, { onboarding });
    const err = applyServerErrors(result, setError);
    if (err) return setFormError(err);
    if (!onboarding) toast.success("Cenovnik je sačuvan.");
    onSaved?.();
  }

  const floors = floorsWithoutLift(SAMPLE_JOB.addresses);
  const hours = estimateHours(SAMPLE_JOB.totalKm, floors);
  const price = pl ? calculatePrice(pl, SAMPLE_JOB) : null;
  const weekend = pl ? calculatePrice(pl, { ...SAMPLE_JOB, weekendOrNight: true }) : null;

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="grid gap-6 lg:grid-cols-[1fr_20rem]"
      noValidate
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {FIELDS.map((f) => (
          <FormField
            key={f.name}
            id={f.name}
            label={f.label}
            error={errors[f.name]?.message}
            hint={f.hint}
          >
            <div className="relative">
              <Input
                id={f.name}
                type="number"
                inputMode="numeric"
                className="pr-16"
                aria-invalid={!!errors[f.name]}
                {...register(f.name, { valueAsNumber: true })}
              />
              <span className="text-muted-foreground pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm">
                {f.suffix}
              </span>
            </div>
          </FormField>
        ))}
      </div>

      <aside className="bg-brand h-fit rounded-xl p-5 text-white lg:sticky lg:top-20">
        <p className="text-sm opacity-80">Primer obračuna</p>
        <p className="mt-1 text-sm">
          Selidba {SAMPLE_JOB.totalKm} km u gradu, {SAMPLE_JOB.workers} radnika, 3. sprat bez lifta,
          demontaža.
        </p>
        {pl && price !== null ? (
          <>
            <dl className="mt-4 grid grid-cols-[1fr_auto] gap-x-3 gap-y-1 text-sm">
              <dt className="opacity-80">Polazna</dt>
              <dd className="text-right">{formatRsd(pl.baseCity)}</dd>
              <dt className="opacity-80">
                Radnici ({SAMPLE_JOB.workers} × {hours.toLocaleString("sr-RS")} h)
              </dt>
              <dd className="text-right">
                {formatRsd(SAMPLE_JOB.workers * hours * pl.workerPerHour)}
              </dd>
              <dt className="opacity-80">Spratovi ({floors})</dt>
              <dd className="text-right">{formatRsd(floors * pl.perFloorNoLift)}</dd>
              <dt className="opacity-80">Demontaža</dt>
              <dd className="text-right">{formatRsd(pl.assemblyFee)}</dd>
            </dl>
            <p className="mt-4 text-3xl font-bold">{formatRsd(price)}</p>
            <p className="text-sm opacity-80">
              Klijent vidi okvirno {formatRsd(priceRange(price).min)} –{" "}
              {formatRsd(priceRange(price).max)}
            </p>
            <p className="mt-2 text-sm opacity-80">Vikendom ili noću: {formatRsd(weekend!)}</p>
          </>
        ) : (
          <p className="mt-4 text-sm opacity-80">Popunite sva polja da vidite primer.</p>
        )}
      </aside>

      <div className="grid gap-3 lg:col-span-2">
        <FormError message={formError} />
        <Button type="submit" size="lg" disabled={isSubmitting}>
          {isSubmitting ? "Čuvam…" : onboarding ? "Sačuvaj i završi" : "Sačuvaj cenovnik"}
        </Button>
      </div>
    </form>
  );
}
