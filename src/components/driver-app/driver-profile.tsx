"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { FormError } from "@/components/forms/form-field";
import { PasswordInput } from "@/components/forms/password-input";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient } from "@/lib/auth-client";
import { authErrorMessage } from "@/lib/auth-errors";
import { PASSWORD_MIN_LENGTH } from "@/lib/validation/auth";
import { updateMyAccount } from "@/server/actions/account";
import { updateMyDriverProfile } from "@/server/actions/driver";

/**
 * Lični podaci i lozinka. `driver`: nalog vozača (vozački ekran); `account`: vlasnik/dispečer
 * (Moj nalog u panelu). Vlasnik u vozačkom režimu vidi podatke bez promene lozinke (`password`).
 */
export function DriverProfile({
  name,
  phone,
  mode = "driver",
  password = true,
}: {
  name: string;
  phone: string;
  /** `client`: nalog klijenta (/moj-nalog) – isti podaci, drugačiji opis telefona. */
  mode?: "driver" | "account" | "client";
  password?: boolean;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [n, setN] = useState(name);
  const [p, setP] = useState(phone);
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="grid gap-4">
      <form
        className="bg-card grid gap-3 rounded-xl border p-4"
        onSubmit={(e) => {
          e.preventDefault();
          start(async () => {
            const save = mode !== "driver" ? updateMyAccount : updateMyDriverProfile;
            const r = await save({ name: n, phone: p });
            if (!r.ok) {
              const first = r.fieldErrors ? Object.values(r.fieldErrors)[0] : undefined;
              return void toast.error(first ?? r.error);
            }
            toast.success("Sačuvano.");
            router.refresh();
          });
        }}
      >
        <h2 className="font-semibold">Podaci</h2>
        <div className="grid gap-1">
          <Label htmlFor="p-name">Ime i prezime</Label>
          <Input id="p-name" value={n} onChange={(e) => setN(e.target.value)} />
        </div>
        <div className="grid gap-1">
          <Label htmlFor="p-phone">
            {mode === "client" ? "Telefon (za upite)" : "Telefon (klijent ga vidi uz posao)"}
          </Label>
          <Input
            id="p-phone"
            type="tel"
            inputMode="tel"
            value={p}
            onChange={(e) => setP(e.target.value)}
          />
        </div>
        <Button type="submit" disabled={pending} className="w-fit">
          Sačuvaj
        </Button>
      </form>

      {password ? (
        <form
          className="bg-card grid gap-3 rounded-xl border p-4"
          onSubmit={(e) => {
            e.preventDefault();
            setError(null);
            if (next.length < PASSWORD_MIN_LENGTH)
              return setError(`Nova lozinka mora imati bar ${PASSWORD_MIN_LENGTH} znakova.`);
            start(async () => {
              const { error: err } = await authClient.changePassword({
                currentPassword: current,
                newPassword: next,
                revokeOtherSessions: false, // ostali uređaji ostaju prijavljeni
              });
              if (err) {
                return setError(
                  err.code === "INVALID_PASSWORD"
                    ? "Trenutna lozinka nije tačna."
                    : authErrorMessage(err),
                );
              }
              setCurrent("");
              setNext("");
              toast.success("Lozinka je promenjena.");
            });
          }}
        >
          <h2 className="font-semibold">Promena lozinke</h2>
          <div className="grid gap-1">
            <Label htmlFor="p-current">Trenutna lozinka</Label>
            <PasswordInput
              id="p-current"
              autoComplete="current-password"
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
            />
          </div>
          <div className="grid gap-1">
            <Label htmlFor="p-new">Nova lozinka</Label>
            <PasswordInput
              id="p-new"
              autoComplete="new-password"
              value={next}
              onChange={(e) => setNext(e.target.value)}
            />
          </div>
          <FormError message={error} />
          <Button type="submit" disabled={pending} className="w-fit">
            Promeni lozinku
          </Button>
          <p className="text-muted-foreground text-xs">
            Zaboravljenu lozinku možete promeniti preko emaila („Zaboravili ste lozinku“ na stranici
            za prijavu).
          </p>
        </form>
      ) : null}
    </div>
  );
}
