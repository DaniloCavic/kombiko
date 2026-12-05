"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { useState } from "react";

import { FormError, FormField } from "@/components/forms/form-field";
import { ImageUpload } from "@/components/forms/image-upload";
import { applyServerErrors } from "@/components/forms/server-errors";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { type CompanyBasicsInput, companyBasicsSchema } from "@/lib/validation/company";
import { saveCompanyBasics } from "@/server/actions/company";

export function BasicsForm({
  companyId,
  initial,
  onboarding,
  onSaved,
}: {
  companyId: string;
  initial: CompanyBasicsInput;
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
  } = useForm<CompanyBasicsInput>({
    resolver: zodResolver(companyBasicsSchema),
    defaultValues: initial,
  });

  async function onSubmit(values: CompanyBasicsInput) {
    setFormError(null);
    const result = await saveCompanyBasics(companyId, values, { onboarding });
    const err = applyServerErrors(result, setError);
    if (err) return setFormError(err);
    if (!onboarding) toast.success("Sačuvano.");
    onSaved?.();
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="grid gap-5" noValidate>
      <div className="grid gap-5 sm:grid-cols-[auto_1fr]">
        <FormField id="logo" label="Logo">
          <Controller
            control={control}
            name="logoKey"
            render={({ field }) => (
              <ImageUpload
                companyId={companyId}
                purpose="logo"
                max={1}
                value={field.value ? [field.value] : []}
                onChange={(keys) => field.onChange(keys[0] ?? null)}
                label="Dodaj logo"
              />
            )}
          />
        </FormField>
        <FormField
          id="cover"
          label="Naslovna slika (opciono)"
          hint="Npr. Vaš kombi ili ekipa. Široka slika."
        >
          <Controller
            control={control}
            name="coverKey"
            render={({ field }) => (
              <ImageUpload
                companyId={companyId}
                purpose="cover"
                max={1}
                aspect="wide"
                value={field.value ? [field.value] : []}
                onChange={(keys) => field.onChange(keys[0] ?? null)}
                label="Dodaj naslovnu"
              />
            )}
          />
        </FormField>
      </div>
      <FormField
        id="description"
        label="O firmi"
        error={errors.description?.message}
        hint="Šta radite, koliko dugo, po čemu ste dobri. Ovo klijenti čitaju na Vašem profilu."
      >
        <Textarea
          id="description"
          rows={5}
          aria-invalid={!!errors.description}
          {...register("description")}
        />
      </FormField>
      <FormError message={formError} />
      <Button type="submit" size="lg" disabled={isSubmitting}>
        {isSubmitting ? "Čuvam…" : onboarding ? "Sačuvaj i nastavi" : "Sačuvaj"}
      </Button>
    </form>
  );
}
