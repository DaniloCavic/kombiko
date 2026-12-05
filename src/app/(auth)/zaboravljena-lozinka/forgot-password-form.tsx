"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { MailCheck } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { FormError, FormField } from "@/components/forms/form-field";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { authClient } from "@/lib/auth-client";
import { authErrorMessage } from "@/lib/auth-errors";
import { type ForgotPasswordInput, forgotPasswordSchema } from "@/lib/validation/auth";

export function ForgotPasswordForm() {
  const [sent, setSent] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordInput>({ resolver: zodResolver(forgotPasswordSchema) });

  async function onSubmit(values: ForgotPasswordInput) {
    setFormError(null);
    const { error } = await authClient.requestPasswordReset({
      email: values.email.trim(),
      redirectTo: "/nova-lozinka",
    });
    // Ne otkrivamo da li nalog postoji: prikazujemo istu poruku, osim kod previše pokušaja.
    if (error?.status === 429) {
      setFormError(authErrorMessage(error));
      return;
    }
    setSent(true);
  }

  if (sent) {
    return (
      <Card>
        <CardHeader>
          <MailCheck className="text-brand-accent size-8" aria-hidden />
          <CardTitle className="text-xl">Proverite email</CardTitle>
          <CardDescription>
            Ako nalog sa tom adresom postoji, poslali smo link za promenu lozinke. Link važi 1 sat.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild variant="outline" className="w-full">
            <Link href="/prijava">Nazad na prijavu</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Zaboravljena lozinka</CardTitle>
        <CardDescription>Unesite email i poslaćemo Vam link za novu lozinku.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4" noValidate>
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
          <FormError message={formError} />
          <Button type="submit" size="lg" disabled={isSubmitting}>
            {isSubmitting ? "Šaljemo…" : "Pošalji link"}
          </Button>
          <p className="text-center text-sm">
            <Link href="/prijava" className="text-muted-foreground hover:underline">
              Nazad na prijavu
            </Link>
          </p>
        </form>
      </CardContent>
    </Card>
  );
}
