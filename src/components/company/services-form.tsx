"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { CheckCard, ToggleRow } from "@/components/forms/controls";
import { FormError, FormField } from "@/components/forms/form-field";
import { applyServerErrors } from "@/components/forms/server-errors";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { CAPABILITIES } from "@/lib/cargo";
import { RADIUS_OPTIONS } from "@/lib/coverage";
import { cn } from "@/lib/utils";
import { type CompanyServicesInput, companyServicesSchema } from "@/lib/validation/company";
import { saveCompanyServices } from "@/server/actions/company";

type Option = { id: string; name: string };

function toggle(list: string[], id: string, on: boolean) {
  return on ? [...new Set([...list, id])] : list.filter((x) => x !== id);
}

export function ServicesForm({
  companyId,
  baseCityName,
  services,
  suggested,
  initial,
  onboarding,
  onSaved,
}: {
  companyId: string;
  baseCityName: string;
  services: Option[];
  suggested: string[];
  initial: CompanyServicesInput;
  onboarding?: boolean;
  onSaved?: () => void;
}) {
  const [formError, setFormError] = useState<string | null>(null);
  const {
    control,
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CompanyServicesInput>({
    resolver: zodResolver(companyServicesSchema),
    // Nova firma: sve usluge unapred uključene (SPEC 12).
    defaultValues: {
      ...initial,
      serviceIds: initial.serviceIds.length ? initial.serviceIds : services.map((s) => s.id),
    },
  });

  async function onSubmit(values: CompanyServicesInput) {
    setFormError(null);
    const result = await saveCompanyServices(companyId, values, { onboarding });
    const err = applyServerErrors(result, setError);
    if (err) return setFormError(err);
    if (!onboarding) toast.success("Sačuvano.");
    onSaved?.();
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="grid gap-6" noValidate>
      <fieldset className="grid gap-2">
        <legend className="mb-1 text-sm font-medium">Koliko daleko idete?</legend>
        <p className="text-muted-foreground text-sm">
          Od sedišta ({baseCityName}). Upit stiže ako je preuzimanje ili dostava u ovom krugu – npr.
          selidba iz vašeg grada do bilo kog mesta u Srbiji. Vi odlučujete da li šaljete ponudu.
        </p>
        <Controller
          control={control}
          name="serviceRadiusKm"
          render={({ field }) => (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
              {RADIUS_OPTIONS.map((o) => (
                <button
                  key={String(o.value)}
                  type="button"
                  aria-pressed={field.value === o.value}
                  onClick={() => field.onChange(o.value)}
                  className={cn(
                    "bg-background rounded-lg border px-3 py-2 text-sm",
                    field.value === o.value && "border-brand bg-brand/5 text-brand font-semibold",
                  )}
                >
                  {o.label}
                </button>
              ))}
            </div>
          )}
        />
      </fieldset>

      <fieldset className="grid gap-2">
        <legend className="mb-1 text-sm font-medium">Usluge</legend>
        <p className="text-muted-foreground text-sm">Isključite samo ono što ne radite.</p>
        <Controller
          control={control}
          name="serviceIds"
          render={({ field }) => (
            <div className="grid gap-2 sm:grid-cols-2">
              {services.map((s) => (
                <CheckCard
                  key={s.id}
                  label={s.name}
                  checked={field.value.includes(s.id)}
                  onChange={(e) => field.onChange(toggle(field.value, s.id, e.target.checked))}
                />
              ))}
            </div>
          )}
        />
        {errors.serviceIds ? (
          <p className="text-destructive text-sm">{errors.serviceIds.message}</p>
        ) : null}
      </fieldset>

      <FormField
        id="otherServices"
        label="Ostale usluge (opciono)"
        error={errors.otherServices?.message}
        hint="Napišite šta još radite, npr. odvoz šuta, prevoz bicikala, selidbe kancelarija."
      >
        <Textarea id="otherServices" rows={2} maxLength={300} {...register("otherServices")} />
      </FormField>

      <ToggleRow label="Radimo i vikendom" hint="Subota i nedelja" {...register("worksWeekends")} />

      <fieldset className="grid gap-2">
        <legend className="mb-1 text-sm font-medium">Šta još prevozimo</legend>
        <p className="text-muted-foreground text-sm">
          Upiti sa takvim stvarima stižu samo firmama koje ih prevoze. Lomljivo, dragoceno i ostalo
          može svaka firma.
        </p>
        <Controller
          control={control}
          name="cargoCapabilities"
          render={({ field }) => (
            <div className="grid gap-2 sm:grid-cols-2">
              {CAPABILITIES.map((c) => (
                <CheckCard
                  key={c.key}
                  label={c.label}
                  hint={
                    suggested.includes(c.key) && !field.value.includes(c.key)
                      ? `${c.hint} · predlog iz vaših vozila`
                      : c.hint
                  }
                  checked={field.value.includes(c.key)}
                  onChange={(e) => field.onChange(toggle(field.value, c.key, e.target.checked))}
                />
              ))}
            </div>
          )}
        />
      </fieldset>

      <FormError message={formError} />
      <Button type="submit" size="lg" disabled={isSubmitting}>
        {isSubmitting ? "Čuvam…" : onboarding ? "Sačuvaj i nastavi" : "Sačuvaj"}
      </Button>
    </form>
  );
}
