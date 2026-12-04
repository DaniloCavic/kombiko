"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  cancelProforma,
  confirmPayment,
  extendSubscription,
  savePaymentAccount,
} from "@/server/actions/admin-billing";

type Result = { ok: boolean; error?: string; fieldErrors?: Record<string, string> };

function useRun() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<Result>, success: string, after?: () => void) =>
    start(async () => {
      const r = await fn();
      if (!r.ok) {
        const first = r.fieldErrors ? Object.values(r.fieldErrors)[0] : undefined;
        return void toast.error(first ?? r.error ?? "Greška.");
      }
      toast.success(success);
      after?.();
      router.refresh();
    });
  return { pending, run };
}

/** A3: potvrda uplate ili poništavanje predračuna. */
export function ProformaActions({ id, label }: { id: string; label: string }) {
  const { pending, run } = useRun();
  return (
    <div className="flex flex-wrap gap-2">
      <Button
        size="sm"
        disabled={pending}
        onClick={() => {
          if (!confirm(`Potvrditi uplatu za ${label}? Paket se odmah produžava i šalje se račun.`))
            return;
          run(() => confirmPayment(id), "Uplata je potvrđena, paket je produžen.");
        }}
      >
        Potvrdi uplatu
      </Button>
      <Button
        size="sm"
        variant="outline"
        disabled={pending}
        onClick={() => {
          if (!confirm(`Poništiti predračun ${label}?`)) return;
          run(() => cancelProforma(id), "Predračun je poništen.");
        }}
      >
        Poništi
      </Button>
    </div>
  );
}

/** A3: poklon ili ručno produženje dana. */
export function ExtendSubscription({ companyId }: { companyId: string }) {
  const { pending, run } = useRun();
  const [open, setOpen] = useState(false);
  const [days, setDays] = useState("14");
  const [note, setNote] = useState("");
  if (!open)
    return (
      <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
        Produži
      </Button>
    );
  return (
    <form
      className="grid w-full gap-2 sm:grid-cols-[6rem_1fr_auto_auto]"
      onSubmit={(e) => {
        e.preventDefault();
        run(
          () => extendSubscription(companyId, { days: Number(days), note }),
          "Paket je produžen.",
          () => setOpen(false),
        );
      }}
    >
      <Input
        type="number"
        min={1}
        max={366}
        value={days}
        onChange={(e) => setDays(e.target.value)}
        aria-label="Broj dana"
      />
      <Input
        value={note}
        onChange={(e) => setNote(e.target.value)}
        maxLength={300}
        placeholder="Poruka firmi (nije obavezno)"
        aria-label="Poruka firmi"
      />
      <Button size="sm" type="submit" disabled={pending}>
        Dodaj dane
      </Button>
      <Button size="sm" type="button" variant="ghost" onClick={() => setOpen(false)}>
        Odustani
      </Button>
    </form>
  );
}

type Account = {
  recipientName: string;
  recipientAddress: string;
  accountNumber: string;
  pib?: string;
  mb?: string;
};

/** A7: podaci za uplatu (idu na predračun i u IPS QR kod). */
export function PaymentAccountForm({ initial }: { initial: Account }) {
  const { pending, run } = useRun();
  const [v, setV] = useState({ pib: "", mb: "", ...initial });
  const field = (key: keyof Account, label: string, placeholder?: string) => (
    <div className="grid gap-1">
      <Label htmlFor={`pa-${key}`}>{label}</Label>
      <Input
        id={`pa-${key}`}
        value={v[key] ?? ""}
        placeholder={placeholder}
        onChange={(e) => setV({ ...v, [key]: e.target.value })}
      />
    </div>
  );
  return (
    <form
      className="grid gap-3 sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        run(() => savePaymentAccount(v), "Podaci za uplatu su sačuvani.");
      }}
    >
      {field("recipientName", "Primalac")}
      {field("recipientAddress", "Adresa primaoca", "Ulica i broj, grad")}
      {field("accountNumber", "Tekući račun", "160-0000000000000-00")}
      <div className="grid grid-cols-2 gap-3">
        {field("pib", "PIB")}
        {field("mb", "Matični broj")}
      </div>
      <Button type="submit" disabled={pending} className="sm:w-fit">
        Sačuvaj
      </Button>
    </form>
  );
}
