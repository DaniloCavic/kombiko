"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { MailCheck } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";

import { FormError, FormField } from "@/components/forms/form-field";
import { PasswordInput } from "@/components/forms/password-input";
import { applyServerErrors } from "@/components/forms/server-errors";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { type SignUpInput, signUpSchema } from "@/lib/validation/auth";
import { registerClientAccount } from "@/server/actions/registration";

import { ResendVerification } from "../resend-verification";

type Output = z.output<typeof signUpSchema>;

/** Nalog klijenta: ime, email, telefon i lozinka. Istorija se vezuje po potvrđenom emailu. */
export function ClientSignUpForm({ email }: { email: string }) {
  const [formError, setFormError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<SignUpInput, unknown, Output>({
    resolver: zodResolver(signUpSchema),
    defaultValues: { email },
  });

  async function onSubmit(values: Output) {
    setFormError(null);
    const result = await registerClientAccount(values);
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
            Kada potvrdite adresu, u nalogu ćete videti sve upite i prevoze poslate sa nje, i one od
            ranije. Ako ne vidite email, pogledajte i folder za neželjenu poštu (spam).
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
        <CardTitle className="text-xl">Nalog za prevoz</CardTitle>
        <CardDescription>
          Na jednom mestu pratite upite, ponude i prevoze, i ocenite firme. Upiti koje ste ranije
          poslali sa iste email adrese automatski se pojavljuju u nalogu.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4" noValidate>
          <FormField id="name" label="Ime i prezime" error={errors.name?.message}>
            <Input
              id="name"
              autoComplete="name"
              aria-invalid={!!errors.name}
              {...register("name")}
            />
          </FormField>
          <FormField
            id="email"
            label="Email"
            error={errors.email?.message}
            hint="Ista adresa koju ste unosili u upitima."
          >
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
            hint="Npr. 064 123 4567. Popunjava se u upitima."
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
            <Link
              href="/prijava?next=/moj-nalog"
              className="text-brand font-medium hover:underline"
            >
              Prijavite se
            </Link>
          </p>
        </form>
      </CardContent>
    </Card>
  );
}
