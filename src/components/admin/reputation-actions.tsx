"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { decideDispute, setReviewHidden, unblockPhone } from "@/server/actions/admin-reputation";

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

/** A4: odluka o sporu uz obrazloženje (ide obema stranama). */
export function DisputeDecision({ disputeId, isReview }: { disputeId: string; isReview: boolean }) {
  const { pending, run } = useRun();
  const [note, setNote] = useState("");
  const decide = (decision: "REMOVED" | "KEPT") =>
    run(() => decideDispute(disputeId, { decision, note }), "Odluka je poslata obema stranama.");
  return (
    <div className="grid gap-2 border-t pt-3">
      <Textarea
        rows={2}
        placeholder="Obrazloženje odluke (vide ga firma i klijent)"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        aria-label="Obrazloženje odluke"
      />
      <div className="flex flex-wrap gap-2">
        <Button variant="destructive" disabled={pending} onClick={() => decide("REMOVED")}>
          {isReview ? "Ukloni ocenu" : "Obriši prijavu"}
        </Button>
        <Button variant="outline" disabled={pending} onClick={() => decide("KEPT")}>
          {isReview ? "Ocena ostaje" : "Prijava ostaje"}
        </Button>
      </div>
    </div>
  );
}

export function ReviewVisibility({ reviewId, hidden }: { reviewId: string; hidden: boolean }) {
  const { pending, run } = useRun();
  return (
    <Button
      size="sm"
      variant="outline"
      disabled={pending}
      onClick={() =>
        run(
          () => setReviewHidden(reviewId, !hidden),
          hidden ? "Ocena je ponovo vidljiva." : "Ocena je sakrivena.",
        )
      }
    >
      {hidden ? "Vrati ocenu" : "Sakrij ocenu"}
    </Button>
  );
}

export function UnblockPhone({ phone }: { phone: string }) {
  const { pending, run } = useRun();
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  if (!open)
    return (
      <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
        Skini blokadu
      </Button>
    );
  return (
    <div className="flex w-full flex-wrap gap-2">
      <Input
        className="min-w-0 flex-1"
        placeholder="Napomena (npr. klijent se javio i objasnio)"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        aria-label="Napomena"
      />
      <Button
        size="sm"
        disabled={pending}
        onClick={() =>
          run(
            () => unblockPhone(phone, note),
            "Blokada je skinuta.",
            () => setOpen(false),
          )
        }
      >
        Potvrdi
      </Button>
    </div>
  );
}
