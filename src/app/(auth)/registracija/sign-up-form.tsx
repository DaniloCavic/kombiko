"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { MailCheck } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { FormError, FormField } from "@/components/forms/form-field";
import { PasswordInput } from "@/components/forms/password-input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { z } from "zod";

import { NativeSelect } from "@/components/forms/controls";
import { applyServerErrors } from "@/components/forms/server-errors";
import { type CompanyRegistrationInput, companyRegistrationSchema } from "@/lib/validation/company";
import { registerCompanyAccount } from "@/server/actions/registration";

import { ResendVerification } from "../resend-verification";

type Output = z.output<typeof companyRegistrationSchema>;

// F1: nalog vlasnika i firma u jednom koraku; ostatak profila ide kroz onboarding.
export function SignUpForm({
  cities,
}: {
  cities: { id: string; name: string; isPilot: boolean }[];
}) {
  const [formError, setFormError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CompanyRegistrationInput, unknown, Output>({
    resolver: zodResolver(companyRegistrationSchema),
    defaultValues: { cityId: "", pib: "", mb: "" },
  });

  async function onSubmit(values: Output) {
    setFormError(null);
    const result = await registerCompanyAccount({
      ...values,
      pib: values.pib ?? "",
      mb: values.mb ?? "",
    });
    const err = applyServerErrors(result, setError);
    if (err) return setFormError(err);
    setSentTo(values.email.trim());
  }

  if (sentTo) {
    return (
      <Card>
        <CardHeader>
          <MailCheck className="text-brand-accent size-8" aria-hidden />
          <CardTitle className="text-xl">Proverite email</CardTitle>
          <CardDescription>
            Poslali smo link za potvrdu na <strong className="text-foreground">{sentTo}</strong>.
            Kliknite na link da aktivirate nalog. Ako ne vidite email, pogledajte i folder za
            neželjenu poštu (spam).
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ResendVerification email={sentTo} />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Registracija prevoznika</CardTitle>
        <CardDescription>
          Napravite nalog za svoju firmu. Prvih 30 dana je besplatno, sa svim Pro funkcijama i bez
          obaveza.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4" noValidate>
          <FormField
            id="companyName"
            label="Naziv firme"
            error={errors.companyName?.message}
            hint="Ili Vaše ime, ako radite kao preduzetnik."
          >
            <Input
              id="companyName"
              aria-invalid={!!errors.companyName}
              {...register("companyName")}
            />
          </FormField>
          <FormField
            id="cityId"
            label="Grad"
            error={errors.cityId?.message}
            hint="Sedište firme. Gradove u kojima radite birate posle."
          >
            <NativeSelect id="cityId" aria-invalid={!!errors.cityId} {...register("cityId")}>
              <option value="">Izaberite grad</option>
              {cities.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          <FormField id="name" label="Vaše ime i prezime" error={errors.name?.message}>
            <Input
              id="name"
              autoComplete="name"
              aria-invalid={!!errors.name}
              {...register("name")}
            />
          </FormField>
          <FormField id="email" label="Email" error={errors.email?.message}>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              inputMode="email"
              aria-invalid={!!errors.email}
              {...register("email")}
            />
          </FormField>
          <FormField
            id="phone"
            label="Telefon"
            error={errors.phone?.message}
            hint="Npr. 064 123 4567. Ne prikazuje se javno."
          >
            <Input
              id="phone"
              type="tel"
              autoComplete="tel"
              inputMode="tel"
              aria-invalid={!!errors.phone}
              {...register("phone")}
            />
          </FormField>
          <FormField
            id="password"
            label="Lozinka"
            error={errors.password?.message}
            hint="Najmanje 8 znakova."
          >
            <PasswordInput
              id="password"
              autoComplete="new-password"
              aria-invalid={!!errors.password}
              {...register("password")}
            />
          </FormField>
          <FormField
            id="passwordConfirm"
            label="Ponovite lozinku"
            error={errors.passwordConfirm?.message}
          >
            <PasswordInput
              id="passwordConfirm"
              autoComplete="new-password"
              aria-invalid={!!errors.passwordConfirm}
              {...register("passwordConfirm")}
            />
          </FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="pib" label="PIB (opciono)" error={errors.pib?.message}>
              <Input id="pib" inputMode="numeric" {...register("pib")} />
            </FormField>
            <FormField id="mb" label="Matični broj (opciono)" error={errors.mb?.message}>
              <Input id="mb" inputMode="numeric" {...register("mb")} />
            </FormField>
          </div>
          <div className="grid gap-1">
            <label className="flex items-start gap-2 text-sm">
              <input
                type="checkbox"
                className="mt-0.5 size-4 accent-[var(--brand)]"
                {...register("acceptTerms")}
              />
              <span>
                Prihvatam{" "}
                <Link href="/uslovi" className="text-brand underline" target="_blank">
                  uslove korišćenja
                </Link>{" "}
                i{" "}
                <Link href="/privatnost" className="text-brand underline" target="_blank">
                  politiku privatnosti
                </Link>
                .
              </span>
            </label>
            {errors.acceptTerms ? (
              <p className="text-destructive text-sm">{errors.acceptTerms.message}</p>
            ) : null}
          </div>
          <FormError message={formError} />
          <Button type="submit" size="lg" disabled={isSubmitting}>
            {isSubmitting ? "Pravimo nalog…" : "Napravi nalog"}
          </Button>
          <p className="text-muted-foreground text-center text-sm">
            Već imate nalog?{" "}
            <Link href="/prijava" className="text-brand font-medium hover:underline">
              Prijavite se
            </Link>
          </p>
        </form>
      </CardContent>
    </Card>
  );
}
