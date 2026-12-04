"use client";

import { useRouter } from "next/navigation";
import { type ReactNode, useState, useTransition } from "react";
import { toast } from "sonner";

import { FormField } from "@/components/forms/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { CityInput, ServiceInput, SettingsInput } from "@/lib/validation/admin";
import { saveCity, saveService, saveSettings } from "@/server/actions/admin-catalog";
import type { ActionResult } from "@/server/actions/types";

function useSave() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const run = (fn: () => Promise<ActionResult>, success: string, after?: () => void) =>
    start(async () => {
      const r = await fn();
      if (!r.ok) {
        setErrors(r.fieldErrors ?? {});
        toast.error(r.error);
        return;
      }
      setErrors({});
      toast.success(success);
      after?.();
      router.refresh();
    });
  return { pending, errors, run };
}

const numberValue = (v: string) => (v === "" ? ("" as unknown as number) : Number(v));

const SETTING_FIELDS: { key: keyof SettingsInput; label: string; hint: string; step?: string }[] = [
  {
    key: "maxRecipientsPerRequest",
    label: "Broj firmi po upitu",
    hint: "Kad klijent šalje upit „svima u blizini“",
  },
  { key: "trialDays", label: "Probni period (dana)", hint: "Za nove firme" },
  { key: "graceDays", label: "Grace period (dana)", hint: "Posle isteka, pre skrivanja" },
  {
    key: "clientNoShowLimit",
    label: "Blokada broja posle",
    hint: "„Nije bio na adresi“ u 12 meseci",
  },
  {
    key: "stairsFactorNarrow",
    label: "Usko stepenište ×",
    hint: "Množilac spratova",
    step: "0.05",
  },
  {
    key: "stairsFactorSpiral",
    label: "Spiralno stepenište ×",
    hint: "Množilac spratova",
    step: "0.05",
  },
];

export function SettingsForm({ initial }: { initial: SettingsInput }) {
  const [v, setV] = useState(initial);
  const { pending, errors, run } = useSave();
  return (
    <form
      className="grid gap-4 sm:grid-cols-3"
      onSubmit={(e) => {
        e.preventDefault();
        run(() => saveSettings(v), "Podešavanja su sačuvana.");
      }}
    >
      {SETTING_FIELDS.map((f) => (
        <FormField key={f.key} id={f.key} label={f.label} hint={f.hint} error={errors[f.key]}>
          <Input
            id={f.key}
            type="number"
            step={f.step ?? "1"}
            value={String(v[f.key] ?? "")}
            onChange={(e) => setV({ ...v, [f.key]: numberValue(e.target.value) })}
          />
        </FormField>
      ))}
      <Button type="submit" className="w-fit sm:col-span-3" disabled={pending}>
        Sačuvaj podešavanja
      </Button>
    </form>
  );
}

function Check({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex items-center gap-2 text-sm">
      <input
        type="checkbox"
        className="size-4 accent-[var(--brand)]"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      {label}
    </label>
  );
}

function Row({ children }: { children: ReactNode }) {
  return (
    <div className="grid gap-3 border-b py-3 last:border-0 sm:grid-cols-[2fr_1fr_1fr_1fr_auto] sm:items-end">
      {children}
    </div>
  );
}

export function CityForm({
  id,
  initial,
  slug,
}: {
  id: string | null;
  initial: CityInput;
  slug?: string;
}) {
  const [v, setV] = useState(initial);
  const { pending, errors, run } = useSave();
  const p = id ?? "new-city";
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        run(
          () => saveCity(id, v),
          id ? "Grad je sačuvan." : "Grad je dodat.",
          () => {
            if (!id) setV(initial);
          },
        );
      }}
    >
      <Row>
        <FormField
          id={`${p}-name`}
          label={slug ? `Naziv (/${slug})` : "Novi grad"}
          error={errors.name}
        >
          <Input
            id={`${p}-name`}
            value={v.name}
            onChange={(e) => setV({ ...v, name: e.target.value })}
          />
        </FormField>
        <FormField id={`${p}-lat`} label="Širina (lat)" error={errors.lat}>
          <Input
            id={`${p}-lat`}
            type="number"
            step="0.0001"
            value={String(v.lat ?? "")}
            onChange={(e) => setV({ ...v, lat: numberValue(e.target.value) })}
          />
        </FormField>
        <FormField id={`${p}-lng`} label="Dužina (lng)" error={errors.lng}>
          <Input
            id={`${p}-lng`}
            type="number"
            step="0.0001"
            value={String(v.lng ?? "")}
            onChange={(e) => setV({ ...v, lng: numberValue(e.target.value) })}
          />
        </FormField>
        <FormField id={`${p}-r`} label="Krug grada (km)" error={errors.radiusKm}>
          <Input
            id={`${p}-r`}
            type="number"
            step="1"
            value={String(v.radiusKm ?? "")}
            onChange={(e) => setV({ ...v, radiusKm: numberValue(e.target.value) })}
          />
        </FormField>
        <div className="flex flex-wrap items-center gap-3">
          <Check
            label="Aktivan"
            checked={v.isActive}
            onChange={(c) => setV({ ...v, isActive: c })}
          />
          <Check label="Pilot" checked={v.isPilot} onChange={(c) => setV({ ...v, isPilot: c })} />
          <Button type="submit" size="sm" disabled={pending}>
            {id ? "Sačuvaj" : "Dodaj"}
          </Button>
        </div>
      </Row>
    </form>
  );
}

export function ServiceForm({ id, initial }: { id: string | null; initial: ServiceInput }) {
  const [v, setV] = useState(initial);
  const { pending, errors, run } = useSave();
  const p = id ?? "new-service";
  return (
    <form
      className="grid gap-3 border-b py-3 last:border-0 sm:grid-cols-[2fr_1fr_auto] sm:items-end"
      onSubmit={(e) => {
        e.preventDefault();
        run(
          () => saveService(id, v),
          id ? "Usluga je sačuvana." : "Usluga je dodata.",
          () => {
            if (!id) setV(initial);
          },
        );
      }}
    >
      <FormField id={`${p}-name`} label={id ? "Naziv" : "Nova usluga"} error={errors.name}>
        <Input
          id={`${p}-name`}
          value={v.name}
          onChange={(e) => setV({ ...v, name: e.target.value })}
        />
      </FormField>
      <FormField id={`${p}-sort`} label="Redosled" error={errors.sortOrder}>
        <Input
          id={`${p}-sort`}
          type="number"
          value={String(v.sortOrder ?? "")}
          onChange={(e) => setV({ ...v, sortOrder: numberValue(e.target.value) })}
        />
      </FormField>
      <div className="flex items-center gap-3">
        <Check label="Aktivna" checked={v.isActive} onChange={(c) => setV({ ...v, isActive: c })} />
        <Button type="submit" size="sm" disabled={pending}>
          {id ? "Sačuvaj" : "Dodaj"}
        </Button>
      </div>
    </form>
  );
}
