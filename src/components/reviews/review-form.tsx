"use client";

import { Star } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { EvidencePhotos, type EvidencePhoto } from "@/components/forms/evidence-photos";
import { FormError } from "@/components/forms/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { submitReview } from "@/server/actions/review";

import { newDraftId } from "./objection-form";

const LABELS = ["", "Loše", "Slabo", "Dobro", "Vrlo dobro", "Odlično"];

/** K7: zvezdice, komentar, ime za prikaz i pitanje o oštećenju. */
export function ReviewForm({
  token,
  defaultName,
  vehicle = null,
}: {
  token: string;
  defaultName: string;
  /** Kombi dodeljen poslu („Renault Master, BG 123-AB“) – klijent potvrđuje da je on došao. */
  vehicle?: string | null;
}) {
  const router = useRouter();
  const [draftId] = useState(newDraftId);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [authorName, setAuthorName] = useState(defaultName);
  const [damage, setDamage] = useState<boolean | null>(null);
  const [vehicleMatched, setVehicleMatched] = useState<boolean | null>(null);
  const [damageDescription, setDamageDescription] = useState("");
  const [photos, setPhotos] = useState<EvidencePhoto[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submit() {
    setError(null);
    setErrors({});
    if (!rating) return setErrors({ rating: "Izaberite ocenu." });
    if (vehicle && vehicleMatched === null)
      return setErrors({ vehicleMatched: "Odgovorite na pitanje." });
    if (damage === null) return setErrors({ damage: "Odgovorite na pitanje." });
    setPending(true);
    const result = await submitReview(token, {
      rating,
      comment,
      authorName,
      damageReported: damage,
      vehicleMatched: vehicle ? vehicleMatched : null,
      damageDescription,
      photoKeys: damage ? photos.map((p) => p.key) : [],
      draftId,
    });
    setPending(false);
    if (!result.ok) {
      setErrors(result.fieldErrors ?? {});
      return setError(result.error);
    }
    router.refresh();
  }

  return (
    <div className="bg-card grid gap-5 rounded-xl border p-4">
      <div className="grid gap-2">
        <p className="font-semibold">Vaša ocena</p>
        <div className="flex items-center gap-1" role="radiogroup" aria-label="Ocena">
          {[1, 2, 3, 4, 5].map((i) => (
            <button
              key={i}
              type="button"
              role="radio"
              aria-checked={rating === i}
              aria-label={`${i} od 5`}
              onClick={() => setRating(i)}
              className="p-1"
            >
              <Star
                className={cn(
                  "size-9",
                  i <= rating ? "fill-amber-400 text-amber-400" : "text-muted-foreground/40",
                )}
                aria-hidden
              />
            </button>
          ))}
          <span className="text-muted-foreground ml-2 text-sm">{LABELS[rating]}</span>
        </div>
        {errors.rating ? <p className="text-destructive text-sm">{errors.rating}</p> : null}
      </div>

      <label className="grid gap-2 text-sm font-medium">
        Komentar (nije obavezno)
        <Textarea
          rows={3}
          maxLength={1000}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Tačni, pažljivi, sve je stiglo celo…"
        />
      </label>

      <label className="grid gap-2 text-sm font-medium">
        Ime za prikaz
        <Input value={authorName} maxLength={40} onChange={(e) => setAuthorName(e.target.value)} />
        <span className="text-muted-foreground font-normal">
          npr. „Marko P.“ – prezime ne mora.
        </span>
        {errors.authorName ? (
          <span className="text-destructive font-normal">{errors.authorName}</span>
        ) : null}
      </label>

      {vehicle ? (
        <div className="grid gap-2 text-sm">
          <p className="font-medium">Da li je došao kombi {vehicle}?</p>
          <div className="flex gap-2">
            {(
              [
                [true, "Da"],
                [false, "Ne, došao je drugi kombi"],
              ] as const
            ).map(([v, label]) => (
              <button
                key={String(v)}
                type="button"
                onClick={() => setVehicleMatched(v)}
                className={cn(
                  "rounded-lg border px-3 py-2",
                  vehicleMatched === v && "border-brand bg-brand text-white",
                )}
              >
                {label}
              </button>
            ))}
          </div>
          {errors.vehicleMatched ? (
            <p className="text-destructive">{errors.vehicleMatched}</p>
          ) : null}
        </div>
      ) : null}

      <div className="grid gap-2 text-sm">
        <p className="font-medium">Da li je nešto oštećeno ili izgubljeno?</p>
        <div className="flex gap-2">
          {[
            [false, "Ne, sve je u redu"],
            [true, "Da"],
          ].map(([v, label]) => (
            <button
              key={String(v)}
              type="button"
              onClick={() => setDamage(v as boolean)}
              className={cn(
                "rounded-lg border px-3 py-2",
                damage === v && "border-brand bg-brand text-white",
              )}
            >
              {label as string}
            </button>
          ))}
        </div>
        {errors.damage ? <p className="text-destructive">{errors.damage}</p> : null}
        {damage ? (
          <div className="grid gap-3 rounded-lg border p-3">
            <label className="grid gap-2 font-medium">
              Šta je oštećeno ili izgubljeno?
              <Textarea
                rows={3}
                maxLength={1000}
                value={damageDescription}
                onChange={(e) => setDamageDescription(e.target.value)}
                placeholder="npr. Ogrebotina na ormaru, polomljena noga stola"
              />
              <span className="text-muted-foreground font-normal">
                Opis se vidi javno uz ocenu.
              </span>
              {errors.damageDescription ? (
                <span className="text-destructive font-normal">{errors.damageDescription}</span>
              ) : null}
            </label>
            <EvidencePhotos
              draftId={draftId}
              value={photos}
              onChange={setPhotos}
              hint="Slike oštećenja vide samo firma i Kombiko (ne prikazuju se javno)."
            />
          </div>
        ) : null}
      </div>

      <FormError message={error} />
      <Button size="lg" onClick={submit} disabled={pending}>
        {pending ? "Šaljem…" : "Pošalji ocenu"}
      </Button>
    </div>
  );
}
