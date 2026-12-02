"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";

import { NativeSelect } from "@/components/forms/controls";
import { FormError, FormField } from "@/components/forms/form-field";
import { applyServerErrors } from "@/components/forms/server-errors";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { type NewCompanyInput, newCompanySchema } from "@/lib/validation/company";
import { createCompany } from "@/server/actions/company";

export function NewCompanyForm({
  cities,
  defaultPhone,
}: {
  cities: { id: string; name: string }[];
  defaultPhone: string;
}) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<NewCompanyInput, unknown, z.output<typeof newCompanySchema>>({
    resolver: zodResolver(newCompanySchema),
    defaultValues: { companyName: "", cityId: "", phone: defaultPhone, pib: "", mb: "" },
  });

  async function onSubmit(values: z.output<typeof newCompanySchema>) {
    setFormError(null);
    const result = await createCompany({ ...values, pib: values.pib ?? "", mb: values.mb ?? "" });
    const err = applyServerErrors(result, setError);
    if (err) return setFormError(err);
    router.push("/panel/onboarding?korak=1");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4" noValidate>
      <FormField id="companyName" label="Naziv firme" error={errors.companyName?.message}>
        <Input id="companyName" {...register("companyName")} />
      </FormField>
      <FormField id="cityId" label="Grad (sedište)" error={errors.cityId?.message}>
        <NativeSelect id="cityId" {...register("cityId")}>
          <option value="">Izaberite grad</option>
          {cities.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </NativeSelect>
      </FormField>
      <FormField id="phone" label="Poslovni telefon" error={errors.phone?.message}>
        <Input id="phone" type="tel" inputMode="tel" {...register("phone")} />
      </FormField>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="pib" label="PIB (opciono)" error={errors.pib?.message}>
          <Input id="pib" inputMode="numeric" {...register("pib")} />
        </FormField>
        <FormField id="mb" label="Matični broj (opciono)" error={errors.mb?.message}>
          <Input id="mb" inputMode="numeric" {...register("mb")} />
        </FormField>
      </div>
      <FormError message={formError} />
      <Button type="submit" size="lg" disabled={isSubmitting}>
        {isSubmitting ? "Pravim firmu…" : "Dodaj firmu"}
      </Button>
    </form>
  );
}
