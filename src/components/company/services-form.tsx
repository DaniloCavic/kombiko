"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { CheckCard, ToggleRow } from "@/components/forms/controls";
import { FormError } from "@/components/forms/form-field";
import { applyServerErrors } from "@/components/forms/server-errors";
import { Button } from "@/components/ui/button";
import { CAPABILITIES } from "@/lib/cargo";
import { type CompanyServicesInput, companyServicesSchema } from "@/lib/validation/company";
import { saveCompanyServices } from "@/server/actions/company";

type Option = { id: string; name: string };
type CityOption = Option & { isPilot: boolean };

function toggle(list: string[], id: string, on: boolean) {
  return on ? [...new Set([...list, id])] : list.filter((x) => x !== id);
}

export function ServicesForm({
  companyId,
  services,
  cities,
  suggested,
  initial,
  onboarding,
  onSaved,
}: {
  companyId: string;
  services: Option[];
  cities: CityOption[];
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
    defaultValues: initial,
  });

  async function onSubmit(values: CompanyServicesInput) {
    setFormError(null);
    const result = await saveCompanyServices(companyId, values, { onboarding });
    const err = applyServerErrors(result, setError);
    if (err) return setFormError(err);
    if (!onboarding) toast.success("Sačuvano.");
    onSaved?.();
  }

  const pilot = cities.filter((c) => c.isPilot);
  const others = cities.filter((c) => !c.isPilot);

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="grid gap-6" noValidate>
      <fieldset className="grid gap-2">
        <legend className="mb-2 text-sm font-medium">Usluge koje nudite</legend>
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

      <fieldset className="grid gap-2">
        <legend className="mb-1 text-sm font-medium">Gradovi u kojima radite</legend>
        <p className="text-muted-foreground text-sm">
          Upite za sada primamo u Beogradu i Novom Sadu; ostali gradovi se uključuju posle pilota.
        </p>
        <Controller
          control={control}
          name="areaCityIds"
          render={({ field }) => (
            <>
              <div className="grid gap-2 sm:grid-cols-2">
                {pilot.map((c) => (
                  <CheckCard
                    key={c.id}
                    label={c.name}
                    hint="Pilot – primate upite"
                    checked={field.value.includes(c.id)}
                    onChange={(e) => field.onChange(toggle(field.value, c.id, e.target.checked))}
                  />
                ))}
              </div>
              <details
                className="rounded-lg border p-3"
                open={field.value.some((id) => others.some((o) => o.id === id))}
              >
                <summary className="cursor-pointer text-sm font-medium">
                  Ostali gradovi (
                  {field.value.filter((id) => others.some((o) => o.id === id)).length} izabrano)
                </summary>
                <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 sm:grid-cols-3">
                  {others.map((c) => (
                    <label key={c.id} className="flex items-center gap-2 py-1 text-sm">
                      <input
                        type="checkbox"
                        className="size-4 accent-[var(--brand)]"
                        checked={field.value.includes(c.id)}
                        onChange={(e) =>
                          field.onChange(toggle(field.value, c.id, e.target.checked))
                        }
                      />
                      {c.name}
                    </label>
                  ))}
                </div>
              </details>
            </>
          )}
        />
        {errors.areaCityIds ? (
          <p className="text-destructive text-sm">{errors.areaCityIds.message}</p>
        ) : null}
      </fieldset>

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
