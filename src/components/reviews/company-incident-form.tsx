"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { FormError } from "@/components/forms/form-field";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { reportCompanyIncident } from "@/server/actions/review";

/** K6: „Firma nije došla / otkazala u poslednji čas“ (posle dogovorenog vremena). */
export function CompanyIncidentForm({ token }: { token: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<"COMPANY_NO_SHOW" | "COMPANY_LATE_CANCEL">("COMPANY_NO_SHOW");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  if (!open) {
    return (
      <Button variant="outline" size="sm" className="w-fit" onClick={() => setOpen(true)}>
        Firma nije došla ili je otkazala?
      </Button>
    );
  }

  async function submit() {
    setPending(true);
    setError(null);
    const result = await reportCompanyIncident(token, { kind, description });
    setPending(false);
    if (!result.ok) return setError(result.fieldErrors?.description ?? result.error);
    router.refresh();
  }

  return (
    <div className="grid gap-2 rounded-lg border bg-white p-3 text-sm">
      {(
        [
          ["COMPANY_NO_SHOW", "Firma nije došla"],
          ["COMPANY_LATE_CANCEL", "Firma je otkazala u poslednji čas"],
        ] as const
      ).map(([k, label]) => (
        <label key={k} className="flex items-center gap-2">
          <input
            type="radio"
            name="incident-kind"
            checked={kind === k}
            onChange={() => setKind(k)}
            className="size-4 accent-[var(--brand)]"
          />
          {label}
        </label>
      ))}
      <Textarea
        rows={3}
        maxLength={1000}
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        placeholder="Šta se desilo? Opis se vidi javno uz profil firme (bez Vašeg imena)."
        aria-label="Opis"
      />
      <FormError message={error} />
      <div className="flex gap-2">
        <Button onClick={submit} disabled={pending}>
          {pending ? "Šaljem…" : "Pošalji prijavu"}
        </Button>
        <Button variant="ghost" onClick={() => setOpen(false)} disabled={pending}>
          Nazad
        </Button>
      </div>
    </div>
  );
}
