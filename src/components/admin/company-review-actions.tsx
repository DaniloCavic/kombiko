"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { approveCompany, rejectCompany, setCompanyVerified } from "@/server/actions/admin";

export function CompanyReviewActions({
  companyId,
  status,
  isVerified,
  rejectReason,
  ready,
  pib,
}: {
  companyId: string;
  status: "PENDING" | "ACTIVE" | "BLOCKED";
  isVerified: boolean;
  rejectReason: string | null;
  ready: boolean;
  pib: string | null;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, success: string) =>
    start(async () => {
      const r = await fn();
      if (!r.ok) return void toast.error(r.error ?? "Greška.");
      toast.success(success);
      setRejecting(false);
      router.refresh();
    });

  return (
    <section className="bg-card grid gap-3 rounded-xl border p-4">
      {status === "PENDING" ? (
        <>
          <p className="text-sm">
            {rejectReason
              ? `Vraćeno firmi: „${rejectReason}“`
              : ready
                ? "Firma je završila podešavanje i čeka odobrenje."
                : "Firma još nije završila podešavanje profila (vozilo i cenovnik)."}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              disabled={pending}
              onClick={() => run(() => approveCompany(companyId), "Firma je odobrena.")}
            >
              Odobri firmu
            </Button>
            <Button variant="outline" disabled={pending} onClick={() => setRejecting((v) => !v)}>
              Odbij uz razlog
            </Button>
          </div>
          {rejecting ? (
            <div className="grid gap-2">
              <Textarea
                placeholder="Npr. Dodajte sliku vozila i ispravite cenovnik – minimalna cena je 400 din."
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                rows={3}
              />
              <Button
                variant="destructive"
                className="w-fit"
                disabled={pending}
                onClick={() => run(() => rejectCompany(companyId, reason), "Firma je obaveštena.")}
              >
                Pošalji razlog firmi
              </Button>
            </div>
          ) : null}
        </>
      ) : (
        <p className="text-sm">
          Firma je {status === "ACTIVE" ? "aktivna i vidi se u pretrazi" : "blokirana"}.
        </p>
      )}

      <label className="flex items-center gap-2 border-t pt-3 text-sm">
        <input
          type="checkbox"
          className="size-4 accent-[var(--brand)]"
          checked={isVerified}
          disabled={pending || !pib}
          onChange={(e) =>
            run(
              () => setCompanyVerified(companyId, e.target.checked),
              e.target.checked ? "Označeno: Registrovana firma." : "Oznaka je uklonjena.",
            )
          }
        />
        Registrovana firma {pib ? `(proverite PIB ${pib} u APR-u)` : "(firma nije unela PIB)"}
      </label>
    </section>
  );
}
