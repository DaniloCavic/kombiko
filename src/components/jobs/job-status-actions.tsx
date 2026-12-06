"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { FormError } from "@/components/forms/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  CANCEL_REASONS,
  type CancelReasonKey,
  type JobStatusKey,
  PAYMENT_METHODS,
  type PaymentMethodKey,
} from "@/lib/jobs";
import { driverAdvanceJob, driverCompleteJob, driverStartJob } from "@/server/actions/driver";
import { advanceJob, cancelJob, completeJob, startJob } from "@/server/actions/job";

type Mode = null | "complete" | "cancel";

/** Dugmad za vozača: Krenuo → Završeno (sa naplatom), ili Otkaži (sa razlogom). */
export function JobStatusActions({
  companyId,
  jobId,
  status,
  agreedAmount,
  nextStep = null,
  driver = false,
}: {
  companyId: string;
  jobId: string;
  status: JobStatusKey;
  agreedAmount: number | null;
  /** Sledeći korak praćenja za klijenta (Sprint 8). */
  nextStep?: "arrived" | "loaded" | null;
  /** Vozačev ekran: svoje akcije, bez otkazivanja (otkazuje vlasnik). */
  driver?: boolean;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [paid, setPaid] = useState(agreedAmount !== null ? String(agreedAmount) : "");
  const [method, setMethod] = useState<PaymentMethodKey>("CASH");
  const [reason, setReason] = useState<CancelReasonKey>("CHANGED_AGREEMENT");
  const [note, setNote] = useState("");

  async function run(fn: () => Promise<{ ok: boolean; error?: string }>, success: string) {
    setPending(true);
    setError(null);
    const result = await fn();
    setPending(false);
    if (!result.ok) return setError(result.error ?? null);
    setMode(null);
    toast.success(success);
    router.refresh();
  }

  if (mode === "complete") {
    return (
      <div className="bg-brand-surface grid gap-2 rounded-lg p-3">
        <label className="grid gap-1 font-medium">
          Naplaćeno (din)
          <Input
            type="number"
            inputMode="numeric"
            value={paid}
            onChange={(e) => setPaid(e.target.value)}
          />
        </label>
        <div className="flex flex-wrap gap-3">
          {PAYMENT_METHODS.map((m) => (
            <label key={m.key} className="flex items-center gap-1.5">
              <input
                type="radio"
                name={`method-${jobId}`}
                checked={method === m.key}
                onChange={() => setMethod(m.key)}
                className="size-4 accent-[var(--brand)]"
              />
              {m.label}
            </label>
          ))}
        </div>
        <FormError message={error} />
        <div className="flex gap-2">
          <Button
            disabled={pending}
            onClick={() =>
              run(
                () =>
                  driver
                    ? driverCompleteJob(jobId, {
                        paidAmount: paid === "" ? NaN : Number(paid),
                        paymentMethod: method,
                      })
                    : completeJob(companyId, jobId, {
                        paidAmount: paid === "" ? NaN : Number(paid),
                        paymentMethod: method,
                      }),
                "Posao je završen.",
              )
            }
          >
            {pending ? "Čuvam…" : "Sačuvaj"}
          </Button>
          <Button variant="ghost" onClick={() => setMode(null)} disabled={pending}>
            Nazad
          </Button>
        </div>
      </div>
    );
  }

  if (mode === "cancel") {
    return (
      <div className="grid gap-2 rounded-lg border p-3">
        <p className="font-medium">Zašto se posao otkazuje?</p>
        {CANCEL_REASONS.map((r) => (
          <label key={r.key} className="flex items-center gap-2">
            <input
              type="radio"
              name={`reason-${jobId}`}
              checked={reason === r.key}
              onChange={() => setReason(r.key)}
              className="size-4 accent-[var(--brand)]"
            />
            {r.label}
          </label>
        ))}
        {reason === "CLIENT_NO_SHOW" || reason === "CLIENT_LAST_MINUTE" ? (
          <p className="text-muted-foreground text-xs">
            Ovo se vidi javno u pouzdanosti (bez imena klijenta), a klijent dobija email i može da
            se usprotivi.
          </p>
        ) : null}
        <Input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={500}
          placeholder="Kratko objašnjenje (nije obavezno)"
          aria-label="Objašnjenje"
        />
        <FormError message={error} />
        <div className="flex gap-2">
          <Button
            variant="destructive"
            disabled={pending}
            onClick={() =>
              run(() => cancelJob(companyId, jobId, { reason, note }), "Posao je otkazan.")
            }
          >
            {pending ? "Čuvam…" : "Otkaži posao"}
          </Button>
          <Button variant="ghost" onClick={() => setMode(null)} disabled={pending}>
            Nazad
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap gap-2">
      {status === "SCHEDULED" ? (
        <Button
          disabled={pending}
          onClick={() =>
            run(() => (driver ? driverStartJob(jobId) : startJob(companyId, jobId)), "Srećan put!")
          }
        >
          Krenuo
        </Button>
      ) : null}
      {nextStep ? (
        <Button
          variant="outline"
          disabled={pending}
          onClick={() =>
            run(
              () =>
                driver ? driverAdvanceJob(jobId, nextStep) : advanceJob(companyId, jobId, nextStep),
              "Klijent vidi novi status.",
            )
          }
        >
          {nextStep === "arrived" ? "Stigao na preuzimanje" : "Utovareno, na putu"}
        </Button>
      ) : null}
      <Button
        variant={status === "IN_PROGRESS" ? "default" : "outline"}
        onClick={() => setMode("complete")}
      >
        Završeno
      </Button>
      {driver ? null : (
        <Button variant="ghost" onClick={() => setMode("cancel")}>
          Otkaži
        </Button>
      )}
      <FormError message={error} />
    </div>
  );
}
