"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { FormError, FormField } from "@/components/forms/form-field";
import { PasswordInput } from "@/components/forms/password-input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { authClient } from "@/lib/auth-client";
import { authErrorMessage } from "@/lib/auth-errors";
import { type SignInInput, signInSchema } from "@/lib/validation/auth";

export function SignInForm({ next }: { next: string | null }) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignInInput>({ resolver: zodResolver(signInSchema) });

  async function onSubmit(values: SignInInput) {
    setFormError(null);
    // Better Auth posle uspešne prijave sam preusmerava na callbackURL.
    // Isti URL se koristi i za link za potvrdu ako email još nije potvrđen.
    const target = next ?? "/panel";
    const { error } = await authClient.signIn.email({
      email: values.email,
      password: values.password,
      callbackURL: target,
    });
    if (error) {
      setFormError(authErrorMessage(error));
      return;
    }
    router.push(target);
    router.refresh();
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Prijava</CardTitle>
        <CardDescription>Prijavite se na panel svoje firme.</CardDescription>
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
          <FormField id="password" label="Lozinka" error={errors.password?.message}>
            <PasswordInput
              id="password"
              autoComplete="current-password"
              aria-invalid={!!errors.password}
              {...register("password")}
            />
          </FormField>
          <div className="-mt-2 text-right text-sm">
            <Link href="/zaboravljena-lozinka" className="text-muted-foreground hover:underline">
              Zaboravili ste lozinku?
            </Link>
          </div>
          <FormError message={formError} />
          <Button type="submit" size="lg" disabled={isSubmitting}>
            {isSubmitting ? "Prijavljivanje…" : "Prijavi se"}
          </Button>
          <p className="text-muted-foreground text-center text-sm">
            Nemate nalog?{" "}
            <Link href="/registracija" className="text-brand font-medium hover:underline">
              Registrujte firmu
            </Link>
          </p>
        </form>
      </CardContent>
    </Card>
  );
}
