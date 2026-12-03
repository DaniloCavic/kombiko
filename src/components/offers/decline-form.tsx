"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { FormError } from "@/components/forms/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DECLINE_REASONS } from "@/lib/validation/offer";
import { declineRequest } from "@/server/actions/offer";

/** F6: „Odbij“ sa razlogom; sklopljeno dok firma ne klikne. */
export function DeclineRequestForm({
  companyId,
  requestId,
}: {
  companyId: string;
  requestId: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<(typeof DECLINE_REASONS)[number]>(DECLINE_REASONS[0]);
  const [note, setNote] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) {
    return (
      <Button variant="outline" onClick={() => setOpen(true)}>
        Odbij upit
      </Button>
    );
  }

  async function submit() {
    setPending(true);
    setError(null);
    const result = await declineRequest(companyId, requestId, { reason, note });
    setPending(false);
    if (!result.ok) return setError(result.error);
    router.refresh();
  }

  return (
    <div className="bg-card grid gap-3 rounded-xl border p-4 text-sm">
      <h2 className="font-semibold">Zašto odbijate?</h2>
      <div className="grid gap-2">
        {DECLINE_REASONS.map((r) => (
          <label key={r} className="flex items-center gap-2">
            <input
              type="radio"
              name="reason"
              checked={reason === r}
              onChange={() => setReason(r)}
              className="size-4 accent-[var(--brand)]"
            />
            {r}
          </label>
        ))}
      </div>
      <Input
        value={note}
        onChange={(e) => setNote(e.target.value)}
        maxLength={300}
        placeholder="Kratko objašnjenje (nije obavezno)"
        aria-label="Objašnjenje"
      />
      <FormError message={error} />
      <div className="flex gap-2">
        <Button variant="destructive" onClick={submit} disabled={pending}>
          {pending ? "Čuvam…" : "Odbij upit"}
        </Button>
        <Button variant="ghost" onClick={() => setOpen(false)} disabled={pending}>
          Nazad
        </Button>
      </div>
      <p className="text-muted-foreground text-xs">
        Razlog vidimo samo mi; klijentu se ne prikazuje.
      </p>
    </div>
  );
}
