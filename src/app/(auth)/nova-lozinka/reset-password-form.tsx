"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CircleCheck, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { FormError, FormField } from "@/components/forms/form-field";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { authClient } from "@/lib/auth-client";
import { authErrorMessage } from "@/lib/auth-errors";
import { type ResetPasswordInput, resetPasswordSchema } from "@/lib/validation/auth";

export function ResetPasswordForm({ token, invalid }: { token: string | null; invalid: boolean }) {
  const [done, setDone] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordInput>({ resolver: zodResolver(resetPasswordSchema) });

  if (invalid || !token) {
    return (
      <Card>
        <CardHeader>
          <TriangleAlert className="text-destructive size-8" aria-hidden />
          <CardTitle className="text-xl">Link nije ispravan ili je istekao</CardTitle>
          <CardDescription>Zatražite novi link za promenu lozinke.</CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild className="w-full">
            <Link href="/zaboravljena-lozinka">Zatraži novi link</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (done) {
    return (
      <Card>
        <CardHeader>
          <CircleCheck className="text-brand-accent size-8" aria-hidden />
          <CardTitle className="text-xl">Lozinka je promenjena</CardTitle>
          <CardDescription>Prijavite se novom lozinkom.</CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild className="w-full">
            <Link href="/prijava">Prijava</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  async function onSubmit(values: ResetPasswordInput) {
    setFormError(null);
    const { error } = await authClient.resetPassword({
      newPassword: values.password,
      token: token!,
    });
    if (error) {
      setFormError(authErrorMessage(error));
      return;
    }
    setDone(true);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Nova lozinka</CardTitle>
        <CardDescription>Unesite novu lozinku za svoj nalog.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4" noValidate>
          <FormField
            id="password"
            label="Nova lozinka"
            error={errors.password?.message}
            hint="Najmanje 8 znakova."
          >
            <Input
              id="password"
              type="password"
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
            <Input
              id="passwordConfirm"
              type="password"
              autoComplete="new-password"
              aria-invalid={!!errors.passwordConfirm}
              {...register("passwordConfirm")}
            />
          </FormField>
          <FormError message={formError} />
          <Button type="submit" size="lg" disabled={isSubmitting}>
            {isSubmitting ? "Čuvamo…" : "Sačuvaj lozinku"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
