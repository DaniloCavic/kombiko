"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { EvidencePhotos, type EvidencePhoto } from "@/components/forms/evidence-photos";
import { FormError } from "@/components/forms/form-field";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { DISPUTE_REASONS, type DisputeReasonKey } from "@/lib/reliability";
import { replyToIncident, replyToReview, requestRemoval } from "@/server/actions/reputation";

import { newDraftId } from "./objection-form";

type Target = { reviewId: string } | { incidentId: string };

/** F12: javni odgovor (jednom) i „Zatraži uklanjanje“. */
export function CompanyReviewActions({
  companyId,
  target,
  canReply,
  canDispute,
}: {
  companyId: string;
  target: Target;
  canReply: boolean;
  canDispute: boolean;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<null | "reply" | "remove">(null);
  const [draftId] = useState(newDraftId);
  const [reply, setReply] = useState("");
  const isReview = "reviewId" in target;
  const reasons = DISPUTE_REASONS.filter((r) =>
    isReview
      ? r.key !== "incident_untrue"
      : ["incident_untrue", "offensive", "personal", "other"].includes(r.key),
  );
  const [reason, setReason] = useState<DisputeReasonKey>(reasons[0].key);
  const [explanation, setExplanation] = useState("");
  const [photos, setPhotos] = useState<EvidencePhoto[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function run(
    fn: () => Promise<{ ok: boolean; error?: string; fieldErrors?: Record<string, string> }>,
    msg: string,
  ) {
    setPending(true);
    setError(null);
    const r = await fn();
    setPending(false);
    if (!r.ok) return setError(Object.values(r.fieldErrors ?? {})[0] ?? r.error ?? null);
    toast.success(msg);
    setMode(null);
    router.refresh();
  }

  if (mode === "reply") {
    return (
      <div className="grid gap-2">
        <Textarea
          rows={3}
          maxLength={1000}
          value={reply}
          onChange={(e) => setReply(e.target.value)}
          placeholder="Odgovor se vidi javno ispod ocene. Budite kratki i ljubazni."
          aria-label="Odgovor"
        />
        <FormError message={error} />
        <div className="flex gap-2">
          <Button
            size="sm"
            disabled={pending}
            onClick={() =>
              run(
                () =>
                  "reviewId" in target
                    ? replyToReview(companyId, target.reviewId, { reply })
                    : replyToIncident(companyId, target.incidentId, { reply }),
                "Odgovor je objavljen.",
              )
            }
          >
            {pending ? "Šaljem…" : "Objavi odgovor"}
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setMode(null)}>
            Nazad
          </Button>
        </div>
        <p className="text-muted-foreground text-xs">Odgovor može samo jednom i ne menja se.</p>
      </div>
    );
  }

  if (mode === "remove") {
    return (
      <div className="grid gap-2 rounded-lg border p-3">
        <p className="font-medium">Zašto tražite uklanjanje?</p>
        {reasons.map((r) => (
          <label key={r.key} className="flex items-center gap-2">
            <input
              type="radio"
              name={`reason-${"reviewId" in target ? target.reviewId : target.incidentId}`}
              checked={reason === r.key}
              onChange={() => setReason(r.key)}
              className="size-4 accent-[var(--brand)]"
            />
            {r.label}
          </label>
        ))}
        <Textarea
          rows={3}
          maxLength={2000}
          value={explanation}
          onChange={(e) => setExplanation(e.target.value)}
          placeholder="Obrazloženje za tim Kombika (ne vidi se javno)"
          aria-label="Obrazloženje"
        />
        <EvidencePhotos
          draftId={draftId}
          value={photos}
          onChange={setPhotos}
          hint="Dokazi, npr. slika stvari pre utovara, poruke ili poziv. Vidi ih samo tim Kombika."
        />
        <FormError message={error} />
        <div className="flex gap-2">
          <Button
            size="sm"
            disabled={pending}
            onClick={() =>
              run(
                () =>
                  requestRemoval(companyId, target, {
                    reason,
                    explanation,
                    photoKeys: photos.map((p) => p.key),
                    draftId,
                  }),
                "Zahtev je poslat. Javićemo Vam odluku emailom.",
              )
            }
          >
            {pending ? "Šaljem…" : "Pošalji zahtev"}
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setMode(null)}>
            Nazad
          </Button>
        </div>
        <p className="text-muted-foreground text-xs">
          Dok ne odlučimo, ocena ili prijava ostaje vidljiva sa oznakom „Osporeno, čeka odluku“.
        </p>
      </div>
    );
  }

  if (!canReply && !canDispute) return null;
  return (
    <div className="flex flex-wrap gap-2">
      {canReply ? (
        <Button size="sm" variant="outline" onClick={() => setMode("reply")}>
          Odgovori javno
        </Button>
      ) : null}
      {canDispute ? (
        <Button size="sm" variant="ghost" onClick={() => setMode("remove")}>
          Zatraži uklanjanje
        </Button>
      ) : null}
    </div>
  );
}
