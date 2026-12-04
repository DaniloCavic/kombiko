"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { FormField } from "@/components/forms/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { adminUpdateCompany, setCompanyBlocked, setCompanyFeatured } from "@/server/actions/admin";

/** A2: istaknuto, blokiranje i izmena osnovnih podataka firme. */
export function CompanyAdminControls({
  companyId,
  status,
  isFeatured,
  initial,
}: {
  companyId: string;
  status: "PENDING" | "ACTIVE" | "BLOCKED";
  isFeatured: boolean;
  initial: { name: string; phone: string; email: string; pib: string };
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [form, setForm] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, success: string) =>
    start(async () => {
      const r = await fn();
      if (!r.ok) {
        toast.error(r.error ?? "Greška.");
        if ("fieldErrors" in r)
          setErrors((r as { fieldErrors?: Record<string, string> }).fieldErrors ?? {});
        return;
      }
      setErrors({});
      toast.success(success);
      router.refresh();
    });

  return (
    <section className="bg-card grid gap-4 rounded-xl border p-4">
      <h2 className="font-semibold">Upravljanje firmom</h2>
      <div className="flex flex-wrap items-center gap-4">
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            className="size-4 accent-[var(--brand)]"
            checked={isFeatured}
            disabled={pending}
            onChange={(e) =>
              run(
                () => setCompanyFeatured(companyId, e.target.checked),
                e.target.checked ? "Firma je istaknuta." : "Oznaka je uklonjena.",
              )
            }
          />
          Istaknuta („Preporučeno“, više mesto u listi)
        </label>
        {status === "BLOCKED" ? (
          <Button
            variant="outline"
            disabled={pending}
            onClick={() =>
              run(() => setCompanyBlocked(companyId, false), "Firma je ponovo aktivna.")
            }
          >
            Odblokiraj
          </Button>
        ) : status === "ACTIVE" ? (
          <Button
            variant="destructive"
            disabled={pending}
            onClick={() => {
              if (confirm("Blokirati firmu? Neće se videti u pretrazi i neće dobijati upite."))
                run(() => setCompanyBlocked(companyId, true), "Firma je blokirana.");
            }}
          >
            Blokiraj firmu
          </Button>
        ) : null}
      </div>
      <form
        className="grid gap-3 border-t pt-4 sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          run(() => adminUpdateCompany(companyId, form), "Podaci su sačuvani.");
        }}
      >
        {(
          [
            ["name", "Naziv"],
            ["phone", "Telefon"],
            ["email", "Email za upite"],
            ["pib", "PIB"],
          ] as const
        ).map(([key, label]) => (
          <FormField key={key} id={`admin-${key}`} label={label} error={errors[key]}>
            <Input
              id={`admin-${key}`}
              value={form[key]}
              onChange={(e) => setForm({ ...form, [key]: e.target.value })}
            />
          </FormField>
        ))}
        <Button type="submit" className="w-fit" disabled={pending}>
          Sačuvaj podatke
        </Button>
      </form>
    </section>
  );
}
