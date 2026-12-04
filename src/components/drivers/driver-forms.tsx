"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { FormError, FormField } from "@/components/forms/form-field";
import { PasswordInput } from "@/components/forms/password-input";
import { applyServerErrors } from "@/components/forms/server-errors";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { type DriverCreateInput, driverCreateSchema } from "@/lib/validation/driver";
import {
  createDriver,
  setDriverActive,
  setDriverPassword,
  signOutDriver,
  updateDriver,
} from "@/server/actions/drivers";

/** Novi vozač: ime i prezime, email, telefon, početna lozinka. */
export function DriverCreateForm({ companyId }: { companyId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<DriverCreateInput>({ resolver: zodResolver(driverCreateSchema) });

  if (!open)
    return (
      <Button onClick={() => setOpen(true)} className="sm:w-fit">
        Dodaj vozača
      </Button>
    );

  async function onSubmit(values: DriverCreateInput) {
    setFormError(null);
    const r = await createDriver(companyId, values);
    const err = applyServerErrors(r, setError);
    if (err) return setFormError(err);
    toast.success("Vozač je dodat. Recite mu email i lozinku za prijavu.");
    reset();
    setOpen(false);
    router.refresh();
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="bg-card grid gap-4 rounded-xl border p-4"
      noValidate
    >
      <h2 className="font-semibold">Novi vozač</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="d-name" label="Ime i prezime" error={errors.name?.message}>
          <Input id="d-name" autoComplete="off" {...register("name")} />
        </FormField>
        <FormField
          id="d-phone"
          label="Telefon"
          error={errors.phone?.message}
          hint="Klijent ga vidi uz posao."
        >
          <Input id="d-phone" type="tel" inputMode="tel" {...register("phone")} />
        </FormField>
        <FormField
          id="d-email"
          label="Email"
          error={errors.email?.message}
          hint="Za prijavu i promenu lozinke."
        >
          <Input id="d-email" type="email" inputMode="email" {...register("email")} />
        </FormField>
        <FormField
          id="d-password"
          label="Početna lozinka"
          error={errors.password?.message}
          hint="Recite je vozaču; može da je promeni u profilu."
        >
          <PasswordInput id="d-password" autoComplete="new-password" {...register("password")} />
        </FormField>
      </div>
      <FormError message={formError} />
      <div className="flex gap-2">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Čuvam…" : "Sačuvaj vozača"}
        </Button>
        <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
          Odustani
        </Button>
      </div>
    </form>
  );
}

type Result = { ok: boolean; error?: string; fieldErrors?: Record<string, string> };

/** Akcije za jednog vozača: izmena, nova lozinka, odjava sa svih uređaja, isključivanje. */
export function DriverActions({
  companyId,
  driver,
}: {
  companyId: string;
  driver: { id: string; name: string; phone: string; isActive: boolean; signedIn: boolean };
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [mode, setMode] = useState<"none" | "edit" | "password">("none");
  const [name, setName] = useState(driver.name);
  const [phone, setPhone] = useState(driver.phone);
  const [password, setPassword] = useState("");

  const run = (fn: () => Promise<Result>, success: string) =>
    start(async () => {
      const r = await fn();
      if (!r.ok) {
        const first = r.fieldErrors ? Object.values(r.fieldErrors)[0] : undefined;
        return void toast.error(first ?? r.error ?? "Greška.");
      }
      toast.success(success);
      setMode("none");
      setPassword("");
      router.refresh();
    });

  if (mode === "edit")
    return (
      <form
        className="grid gap-2 sm:grid-cols-[1fr_1fr_auto_auto]"
        onSubmit={(e) => {
          e.preventDefault();
          run(() => updateDriver(companyId, driver.id, { name, phone }), "Sačuvano.");
        }}
      >
        <Input value={name} onChange={(e) => setName(e.target.value)} aria-label="Ime i prezime" />
        <Input
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          type="tel"
          aria-label="Telefon"
        />
        <Button size="sm" type="submit" disabled={pending}>
          Sačuvaj
        </Button>
        <Button size="sm" type="button" variant="ghost" onClick={() => setMode("none")}>
          Odustani
        </Button>
      </form>
    );

  if (mode === "password")
    return (
      <form
        className="grid gap-2 sm:grid-cols-[1fr_auto_auto]"
        onSubmit={(e) => {
          e.preventDefault();
          run(
            () => setDriverPassword(companyId, driver.id, password),
            "Nova lozinka je postavljena. Vozač je odjavljen sa svih uređaja.",
          );
        }}
      >
        <PasswordInput
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="new-password"
          aria-label="Nova lozinka"
          placeholder="Nova lozinka (bar 8 znakova)"
        />
        <Button size="sm" type="submit" disabled={pending}>
          Postavi lozinku
        </Button>
        <Button size="sm" type="button" variant="ghost" onClick={() => setMode("none")}>
          Odustani
        </Button>
      </form>
    );

  return (
    <div className="flex flex-wrap gap-2">
      <Button size="sm" variant="outline" onClick={() => setMode("edit")}>
        Izmeni
      </Button>
      <Button size="sm" variant="outline" onClick={() => setMode("password")}>
        Nova lozinka
      </Button>
      {driver.signedIn ? (
        <Button
          size="sm"
          variant="outline"
          disabled={pending}
          onClick={() => {
            if (!confirm(`Odjaviti ${driver.name} sa svih uređaja?`)) return;
            run(() => signOutDriver(companyId, driver.id), "Vozač je odjavljen sa svih uređaja.");
          }}
        >
          Odjavi sa svih uređaja
        </Button>
      ) : null}
      <Button
        size="sm"
        variant="ghost"
        disabled={pending}
        onClick={() => {
          if (driver.isActive && !confirm(`Isključiti ${driver.name}? Neće moći da se prijavi.`))
            return;
          run(
            () => setDriverActive(companyId, driver.id, !driver.isActive),
            driver.isActive ? "Vozač je isključen." : "Vozač je ponovo uključen.",
          );
        }}
      >
        {driver.isActive ? "Isključi" : "Uključi"}
      </Button>
    </div>
  );
}
