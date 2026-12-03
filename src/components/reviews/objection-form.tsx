"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { EvidencePhotos, type EvidencePhoto } from "@/components/forms/evidence-photos";
import { FormError } from "@/components/forms/form-field";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { submitObjection } from "@/server/actions/review";

export function newDraftId() {
  const bytes = crypto.getRandomValues(new Uint8Array(18));
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

/** F7/A4: klijent osporava „nije bio na adresi / otkazao u poslednji čas“. */
export function ObjectionForm({ token }: { token: string }) {
  const router = useRouter();
  const [draftId] = useState(newDraftId);
  const [explanation, setExplanation] = useState("");
  const [photos, setPhotos] = useState<EvidencePhoto[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submit() {
    setPending(true);
    setError(null);
    const result = await submitObjection(token, {
      explanation,
      photoKeys: photos.map((p) => p.key),
      draftId,
    });
    setPending(false);
    if (!result.ok) return setError(result.fieldErrors?.explanation ?? result.error);
    router.refresh();
  }

  return (
    <div className="bg-card grid gap-4 rounded-xl border p-4">
      <label className="grid gap-2 text-sm font-medium">
        Šta se zapravo desilo?
        <Textarea
          rows={5}
          maxLength={2000}
          value={explanation}
          onChange={(e) => setExplanation(e.target.value)}
          placeholder="npr. Bio sam na adresi od 9 do 11 h, zvao sam firmu dva puta…"
        />
      </label>
      <EvidencePhotos
        draftId={draftId}
        value={photos}
        onChange={setPhotos}
        hint="Dokazi, npr. snimak ekrana poziva ili poruka. Vidi ih samo tim Kombika."
      />
      <FormError message={error} />
      <Button size="lg" onClick={submit} disabled={pending}>
        {pending ? "Šaljem…" : "Pošalji prigovor"}
      </Button>
    </div>
  );
}
