"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { NativeSelect } from "@/components/forms/controls";
import { FormError, FormField } from "@/components/forms/form-field";
import { applyServerErrors } from "@/components/forms/server-errors";
import { TimeSelect } from "@/components/forms/time-select";
import { AddressAutocomplete } from "@/components/request/address-autocomplete";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { DETOUR_OPTIONS } from "@/lib/return-trips";
import {
  type ReturnTripInput,
  type ReturnTripOutput,
  returnTripSchema,
} from "@/lib/validation/return-trip";
import { createReturnTrip, updateReturnTrip } from "@/server/actions/return-trip";
import { cn } from "@/lib/utils";

type Place = { name: string; lat: number; lng: number };

/** Objava i izmena prazne ture (F14): od, do, polazak, kombi, prostor, odstupanje, cena. */
export function TripForm({
  companyId,
  tripId,
  initial,
  vehicles,
}: {
  companyId: string;
  tripId?: string;
  initial: ReturnTripInput;
  vehicles: { id: string; name: string }[];
}) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    control,
    handleSubmit,
    setError,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<ReturnTripInput, unknown, ReturnTripOutput>({
    resolver: zodResolver(returnTripSchema),
    defaultValues: initial,
  });
  const priceType = useWatch({ control, name: "priceType" });
  const freeSpace = useWatch({ control, name: "freeSpace" });
  const departFrom = useWatch({ control, name: "departFrom" });

  async function onSubmit(values: ReturnTripOutput) {
    setFormError(null);
    const result = tripId
      ? await updateReturnTrip(companyId, tripId, values)
      : await createReturnTrip(companyId, values);
    const err = applyServerErrors(result, setError);
    if (err) return setFormError(err);
    toast.success(tripId ? "Tura je izmenjena." : "Tura je objavljena.");
    router.push("/panel/ture");
    router.refresh();
  }

  const placeField = (name: "from" | "to", label: string, placeholder: string) => (
    <FormField
      id={`trip-${name}`}
      label={label}
      error={errors[name]?.name?.message ?? errors[name]?.lat?.message ?? errors[name]?.message}
    >
      <Controller
        control={control}
        name={name}
        render={({ field }) => {
          const v = field.value as Partial<Place> | undefined;
          return (
            <AddressAutocomplete
              id={`trip-${name}`}
              value={{ address: v?.name ?? "", lat: v?.lat ?? null, lng: v?.lng ?? null }}
              placeholder={placeholder}
              hideHint
              invalid={!!errors[name]}
              onChange={(a) =>
                field.onChange({
                  name: a.address,
                  lat: a.lat ?? (undefined as unknown as number),
                  lng: a.lng ?? (undefined as unknown as number),
                })
              }
            />
          );
        }}
      />
    </FormField>
  );

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="grid gap-5" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        {placeField("from", "Od (polazište)", "npr. Novi Sad")}
        {placeField("to", "Do (odredište)", "npr. Beograd")}
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <FormField id="departFrom" label="Polazak od" error={errors.departFrom?.message}>
          <Input
            id="departFrom"
            type="date"
            {...register("departFrom", {
              onChange: (e) => setValue("departTo", e.target.value),
            })}
          />
        </FormField>
        <FormField
          id="departTo"
          label="do (ako nije tačno poznat dan)"
          error={errors.departTo?.message}
        >
          <Input id="departTo" type="date" min={departFrom} {...register("departTo")} />
        </FormField>
        <FormField id="timeFrom" label="Okvirno vreme polaska">
          <TimeSelect id="timeFrom" placeholder="Nije bitno" {...register("timeFrom")} />
        </FormField>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <FormField id="vehicleId" label="Kombi">
          <Controller
            control={control}
            name="vehicleId"
            render={({ field }) => (
              <NativeSelect
                id="vehicleId"
                value={field.value ?? ""}
                onChange={(e) => field.onChange(e.target.value || null)}
              >
                <option value="">Nije izabran</option>
                {vehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name}
                  </option>
                ))}
              </NativeSelect>
            )}
          />
        </FormField>
        <FormField id="freeSpace" label="Slobodno">
          <NativeSelect id="freeSpace" {...register("freeSpace")}>
            <option value="FULL">Ceo kombi</option>
            <option value="PARTIAL">Deo prostora</option>
          </NativeSelect>
        </FormField>
        {freeSpace === "PARTIAL" ? (
          <FormField id="freeVolumeM3" label="Slobodno m³" error={errors.freeVolumeM3?.message}>
            <Input
              id="freeVolumeM3"
              type="number"
              step="0.5"
              inputMode="decimal"
              {...register("freeVolumeM3", { valueAsNumber: true })}
            />
          </FormField>
        ) : null}
      </div>

      <FormField
        id="maxDetourKm"
        label="Koliko možete da skrenete sa puta"
        hint="Preuzimanje i dostava mogu biti toliko km od polazišta i odredišta."
        error={errors.maxDetourKm?.message}
      >
        <NativeSelect id="maxDetourKm" {...register("maxDetourKm", { valueAsNumber: true })}>
          {DETOUR_OPTIONS.map((km) => (
            <option key={km} value={km}>
              do {km} km
            </option>
          ))}
        </NativeSelect>
      </FormField>

      <fieldset className="grid gap-3">
        <legend className="mb-2 text-sm font-medium">Cena</legend>
        <div className="grid grid-cols-2 gap-2">
          {(
            [
              ["FIXED", "Fiksna cena ture"],
              ["DISCOUNT", "Popust na cenovnik"],
            ] as const
          ).map(([key, label]) => (
            <label
              key={key}
              className={cn(
                "flex cursor-pointer items-center gap-2 rounded-lg border p-3 text-sm",
                priceType === key && "border-brand bg-brand/5",
              )}
            >
              <input
                type="radio"
                value={key}
                {...register("priceType")}
                className="accent-[var(--brand)]"
              />
              {label}
            </label>
          ))}
        </div>
        {priceType === "FIXED" ? (
          <FormField id="fixedPrice" label="Cena ture (din)" error={errors.fixedPrice?.message}>
            <Input
              id="fixedPrice"
              type="number"
              inputMode="numeric"
              {...register("fixedPrice", { valueAsNumber: true })}
            />
          </FormField>
        ) : (
          <FormField
            id="discountPct"
            label="Popust (%)"
            hint="Klijent dobija cenu po vašem cenovniku umanjenu za ovaj procenat."
            error={errors.discountPct?.message}
          >
            <Input
              id="discountPct"
              type="number"
              inputMode="numeric"
              {...register("discountPct", { valueAsNumber: true })}
            />
          </FormField>
        )}
      </fieldset>

      <FormField id="note" label="Napomena" error={errors.note?.message}>
        <Textarea
          id="note"
          rows={2}
          placeholder="npr. Može i usput Inđija i Stara Pazova"
          {...register("note")}
        />
      </FormField>

      <FormError message={formError} />
      <Button type="submit" size="lg" disabled={isSubmitting} className="w-fit">
        {isSubmitting ? "Čuvam…" : tripId ? "Sačuvaj izmene" : "Objavi turu"}
      </Button>
    </form>
  );
}
