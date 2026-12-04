"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Controller, useFieldArray, useForm } from "react-hook-form";
import { toast } from "sonner";

import { CheckCard, NativeSelect, ToggleRow } from "@/components/forms/controls";
import { FormError, FormField } from "@/components/forms/form-field";
import { ImageUpload } from "@/components/forms/image-upload";
import { applyServerErrors } from "@/components/forms/server-errors";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  VEHICLE_BODY_TYPES,
  VEHICLE_DOCUMENT_TYPES,
  type VehicleInput,
  type VehicleOutput,
  vehicleSchema,
} from "@/lib/validation/vehicle";
import { createVehicle, deleteVehicle, updateVehicle } from "@/server/actions/vehicle";

export const EMPTY_VEHICLE: VehicleInput = {
  name: "",
  plate: "",
  payloadKg: "",
  volumeM3: "",
  lengthM: "",
  widthM: "",
  heightM: "",
  bodyType: "VAN",
  hasLift: false,
  isRefrigerated: false,
  isActive: true,
  photos: [],
  documents: [],
};

export function VehicleForm({
  companyId,
  vehicleId,
  initial = EMPTY_VEHICLE,
  onboarding,
  onSaved,
}: {
  companyId: string;
  vehicleId?: string;
  initial?: VehicleInput;
  onboarding?: boolean;
  onSaved?: () => void;
}) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<VehicleInput, unknown, VehicleOutput>({
    resolver: zodResolver(vehicleSchema),
    defaultValues: initial,
  });
  const docs = useFieldArray({ control, name: "documents" });

  async function onSubmit(values: VehicleOutput) {
    setFormError(null);
    const payload = values;
    const result = vehicleId
      ? await updateVehicle(companyId, vehicleId, payload)
      : await createVehicle(companyId, payload, { onboarding });
    const err = applyServerErrors(result, setError);
    if (err) return setFormError(err);
    if (result.ok && result.data?.needsTopUp) {
      toast.warning(
        "Kombi je sačuvan kao neaktivan: u plaćenom paketu su svi kombiji zauzeti. Doplatite ga na stranici Paket.",
        { duration: 10000 },
      );
      return router.push("/panel/paket");
    }
    toast.success(vehicleId ? "Vozilo je sačuvano." : "Vozilo je dodato.");
    if (onSaved) onSaved();
    else router.push("/panel/vozila");
  }

  async function onDelete() {
    if (!vehicleId) return;
    setDeleting(true);
    const result = await deleteVehicle(companyId, vehicleId);
    setDeleting(false);
    if (!result.ok) return setFormError(result.error);
    toast.success("Vozilo je obrisano.");
    router.push("/panel/vozila");
  }

  const num = { valueAsNumber: true } as const;

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="grid gap-5" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          id="name"
          label="Naziv vozila"
          error={errors.name?.message}
          hint="Npr. Renault Master L3H2"
        >
          <Input id="name" aria-invalid={!!errors.name} {...register("name")} />
        </FormField>
        <FormField
          id="plate"
          label="Tablice"
          error={errors.plate?.message}
          hint="Jedne tablice = jedan kombi na Kombiku. Klijent ih vidi tek kad mu dodelite kombi."
        >
          <Input id="plate" autoCapitalize="characters" {...register("plate")} />
        </FormField>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <FormField
          id="payloadKg"
          label="Nosivost (kg)"
          error={errors.payloadKg?.message}
          hint="Kombi: obično 800–1.500 kg"
        >
          <Input
            id="payloadKg"
            type="number"
            inputMode="numeric"
            aria-invalid={!!errors.payloadKg}
            {...register("payloadKg", num)}
          />
        </FormField>
        <FormField
          id="volumeM3"
          label="Zapremina (m³)"
          error={errors.volumeM3?.message}
          hint="Kombi: obično 8–20 m³"
        >
          <Input
            id="volumeM3"
            type="number"
            step="0.1"
            inputMode="decimal"
            {...register("volumeM3", num)}
          />
        </FormField>
      </div>

      <fieldset className="grid gap-2">
        <legend className="mb-2 text-sm font-medium">Tip vozila</legend>
        <Controller
          control={control}
          name="bodyType"
          render={({ field }) => (
            <div className="grid gap-2 sm:grid-cols-3">
              {VEHICLE_BODY_TYPES.map((t) => (
                <CheckCard
                  key={t.key}
                  type="radio"
                  name="bodyType"
                  label={t.label}
                  hint={t.hint}
                  checked={field.value === t.key}
                  onChange={() => field.onChange(t.key)}
                />
              ))}
            </div>
          )}
        />
      </fieldset>

      <fieldset className="grid gap-2">
        <legend className="mb-1 text-sm font-medium">Tovarni prostor u metrima (opciono)</legend>
        <p className="text-muted-foreground text-sm">
          Npr. 3,6 × 1,8 × 1,9 m. Pomaže klijentu da proceni da li sve staje.
        </p>
        <div className="grid grid-cols-3 gap-2">
          <Input
            type="number"
            step="0.01"
            inputMode="decimal"
            placeholder="Dužina"
            aria-label="Dužina u metrima"
            {...register("lengthM", num)}
          />
          <Input
            type="number"
            step="0.01"
            inputMode="decimal"
            placeholder="Širina"
            aria-label="Širina u metrima"
            {...register("widthM", num)}
          />
          <Input
            type="number"
            step="0.01"
            inputMode="decimal"
            placeholder="Visina"
            aria-label="Visina u metrima"
            {...register("heightM", num)}
          />
        </div>
        {errors.lengthM || errors.widthM || errors.heightM ? (
          <p className="text-destructive text-sm">
            {errors.lengthM?.message ?? errors.widthM?.message ?? errors.heightM?.message}
          </p>
        ) : null}
      </fieldset>

      <div className="grid divide-y rounded-lg border px-3">
        <ToggleRow
          label="Hidraulična rampa (podizna platforma)"
          hint="Za teške stvari: klavir, sef, palete"
          {...register("hasLift")}
        />
        <ToggleRow label="Hladnjača" {...register("isRefrigerated")} />
        <ToggleRow
          label="Aktivno"
          hint="Samo aktivna vozila rade, naplaćuju se i prikazuju na profilu."
          {...register("isActive")}
        />
      </div>

      <FormField id="photos" label="Slike vozila (do 6)">
        <Controller
          control={control}
          name="photos"
          render={({ field }) => (
            <ImageUpload
              companyId={companyId}
              purpose="vehicle"
              max={6}
              value={field.value}
              onChange={field.onChange}
            />
          )}
        />
      </FormField>

      <fieldset className="grid gap-3">
        <legend className="mb-1 text-sm font-medium">Dokumenti i rokovi</legend>
        <p className="text-muted-foreground text-sm">
          Podsetnik stiže emailom 30, 7 i 1 dan pre isteka.
        </p>
        {docs.fields.map((f, i) => {
          const e = errors.documents?.[i];
          return (
            <div
              key={f.id}
              className="grid gap-2 rounded-lg border p-3 sm:grid-cols-[1fr_1fr_auto] sm:items-start"
            >
              <NativeSelect aria-label="Vrsta dokumenta" {...register(`documents.${i}.type`)}>
                {VEHICLE_DOCUMENT_TYPES.map((t) => (
                  <option key={t.key} value={t.key}>
                    {t.label}
                  </option>
                ))}
              </NativeSelect>
              <div className="grid gap-1">
                <Input
                  type="date"
                  aria-label="Datum isteka"
                  {...register(`documents.${i}.expiresAt`)}
                />
                {e?.expiresAt?.message ? (
                  <p className="text-destructive text-sm">{e.expiresAt.message}</p>
                ) : null}
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => docs.remove(i)}
                aria-label="Ukloni dokument"
              >
                <Trash2 />
              </Button>
              <div className="grid gap-1 sm:col-span-3">
                <Input
                  placeholder="Naziv (samo za „Ostalo“, npr. CMR polisa)"
                  {...register(`documents.${i}.label`)}
                />
                {e?.label?.message ? (
                  <p className="text-destructive text-sm">{e.label.message}</p>
                ) : null}
              </div>
            </div>
          );
        })}
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="w-fit"
          onClick={() =>
            docs.append({
              type: docs.fields.length === 0 ? "REGISTRATION" : "INSURANCE",
              label: "",
              expiresAt: "",
            })
          }
        >
          <Plus /> Dodaj dokument
        </Button>
      </fieldset>

      <FormError message={formError} />
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button type="submit" size="lg" disabled={isSubmitting} className="sm:flex-1">
          {isSubmitting
            ? "Čuvam…"
            : onboarding
              ? "Sačuvaj i nastavi"
              : vehicleId
                ? "Sačuvaj izmene"
                : "Dodaj vozilo"}
        </Button>
        {vehicleId ? (
          <Button type="button" variant="outline" size="lg" onClick={onDelete} disabled={deleting}>
            <Trash2 /> {deleting ? "Brišem…" : "Obriši vozilo"}
          </Button>
        ) : null}
      </div>
    </form>
  );
}
