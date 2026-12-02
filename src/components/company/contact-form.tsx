"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, X } from "lucide-react";
import { useState } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { toast } from "sonner";

import { NativeSelect } from "@/components/forms/controls";
import { FormError, FormField } from "@/components/forms/form-field";
import { applyServerErrors } from "@/components/forms/server-errors";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { z } from "zod";

import { type CompanyContactInput, companyContactSchema } from "@/lib/validation/company";
import { phoneSchema } from "@/lib/validation/phone";
import { saveCompanyContact } from "@/server/actions/company";

// RHF useFieldArray radi sa objektima, pa su dodatni brojevi u formi { value }.
const contactFormSchema = companyContactSchema.extend({
  extraPhones: z.array(z.object({ value: phoneSchema })).max(3, "Najviše 3 dodatna broja."),
});
type FormValues = z.input<typeof contactFormSchema>;
type FormOutput = z.output<typeof contactFormSchema>;

export function ContactForm({
  companyId,
  cities,
  initial,
}: {
  companyId: string;
  cities: { id: string; name: string }[];
  initial: CompanyContactInput;
}) {
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormValues, unknown, FormOutput>({
    resolver: zodResolver(contactFormSchema),
    defaultValues: { ...initial, extraPhones: initial.extraPhones.map((value) => ({ value })) },
  });
  const phones = useFieldArray({ control, name: "extraPhones" });

  async function onSubmit(values: FormOutput) {
    setFormError(null);
    const result = await saveCompanyContact(companyId, {
      ...values,
      pib: values.pib ?? "",
      mb: values.mb ?? "",
      extraPhones: values.extraPhones.map((p) => p.value),
    });
    const err = applyServerErrors(result, setError);
    if (err) return setFormError(err);
    toast.success("Sačuvano.");
  }

  const phoneErrors = errors.extraPhones;

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4" noValidate>
      <FormField id="name" label="Naziv firme" error={errors.name?.message}>
        <Input id="name" aria-invalid={!!errors.name} {...register("name")} />
      </FormField>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          id="phone"
          label="Poslovni telefon"
          error={errors.phone?.message}
          hint="Klijent ga vidi tek kad mu pošaljete ponudu."
        >
          <Input id="phone" type="tel" inputMode="tel" {...register("phone")} />
        </FormField>
        <FormField id="email" label="Email za upite" error={errors.email?.message}>
          <Input id="email" type="email" inputMode="email" {...register("email")} />
        </FormField>
      </div>
      <div className="grid gap-2">
        <span className="text-sm font-medium">Dodatni brojevi (do 3)</span>
        {phones.fields.map((f, i) => (
          <div key={f.id} className="grid gap-1">
            <div className="flex gap-2">
              <Input
                type="tel"
                inputMode="tel"
                aria-label={`Dodatni broj ${i + 1}`}
                {...register(`extraPhones.${i}.value`)}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => phones.remove(i)}
                aria-label="Ukloni broj"
              >
                <X />
              </Button>
            </div>
            {phoneErrors?.[i]?.value?.message ? (
              <p className="text-destructive text-sm">{phoneErrors[i]?.value?.message}</p>
            ) : null}
          </div>
        ))}
        {phones.fields.length < 3 ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="w-fit"
            onClick={() => phones.append({ value: "" })}
          >
            <Plus /> Dodaj broj
          </Button>
        ) : null}
      </div>
      <FormField id="cityId" label="Sedište firme" error={errors.cityId?.message}>
        <NativeSelect id="cityId" {...register("cityId")}>
          {cities.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </NativeSelect>
      </FormField>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          id="pib"
          label="PIB (opciono)"
          error={errors.pib?.message}
          hint="Sa PIB-om admin može da označi „Registrovana firma“."
        >
          <Input id="pib" inputMode="numeric" {...register("pib")} />
        </FormField>
        <FormField id="mb" label="Matični broj (opciono)" error={errors.mb?.message}>
          <Input id="mb" inputMode="numeric" {...register("mb")} />
        </FormField>
      </div>
      <FormError message={formError} />
      <Button type="submit" size="lg" disabled={isSubmitting}>
        {isSubmitting ? "Čuvam…" : "Sačuvaj"}
      </Button>
    </form>
  );
}
