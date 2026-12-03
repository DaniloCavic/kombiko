"use client";

import { Camera, Loader2, X } from "lucide-react";
import { useRef, useState } from "react";

import { resizeImage } from "@/lib/image-resize";

export type EvidencePhoto = { key: string; preview: string };

/** Slike oštećenja ili dokazi: smanjuju se na telefonu, idu u privatni deo (vidi ih samo ko treba). */
export function EvidencePhotos({
  draftId,
  value,
  onChange,
  max = 5,
  hint,
}: {
  draftId: string;
  value: EvidencePhoto[];
  onChange: (v: EvidencePhoto[]) => void;
  max?: number;
  hint: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(0);
  const [error, setError] = useState<string | null>(null);

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setError(null);
    const chosen = Array.from(files).slice(0, max - value.length);
    setBusy(chosen.length);
    const added: EvidencePhoto[] = [];
    for (const file of chosen) {
      try {
        const blob = await resizeImage(file);
        const form = new FormData();
        form.set("draftId", draftId);
        form.set("purpose", "evidence");
        form.set("file", blob, "slika");
        const res = await fetch("/api/upload/request", { method: "POST", body: form });
        const json = (await res.json().catch(() => ({}))) as { key?: string; error?: string };
        if (!res.ok || !json.key) throw new Error(json.error ?? "Slika nije sačuvana.");
        added.push({ key: json.key, preview: URL.createObjectURL(blob) });
      } catch (e) {
        setError(e instanceof Error ? e.message : "Slika nije sačuvana.");
      } finally {
        setBusy((b) => b - 1);
      }
    }
    if (added.length) onChange([...value, ...added]);
    if (input.current) input.current.value = "";
  }

  return (
    <div className="grid gap-2">
      <p className="text-muted-foreground text-sm">{hint}</p>
      {value.length ? (
        <ul className="grid grid-cols-4 gap-2 sm:grid-cols-5">
          {value.map((p) => (
            <li key={p.key} className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={p.preview}
                alt=""
                className="aspect-square w-full rounded-md object-cover"
              />
              <button
                type="button"
                onClick={() => onChange(value.filter((x) => x.key !== p.key))}
                className="absolute top-1 right-1 rounded-full bg-white/90 p-0.5"
                aria-label="Ukloni sliku"
              >
                <X className="size-4" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {value.length < max ? (
        <button
          type="button"
          onClick={() => input.current?.click()}
          disabled={busy > 0}
          className="text-muted-foreground hover:border-brand hover:text-brand flex items-center justify-center gap-2 rounded-lg border-2 border-dashed p-3 text-sm"
        >
          {busy ? (
            <Loader2 className="size-4 animate-spin" aria-hidden />
          ) : (
            <Camera className="size-4" aria-hidden />
          )}
          {busy ? "Šaljem sliku…" : `Dodaj slike (do ${max})`}
        </button>
      ) : null}
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        hidden
        onChange={(e) => upload(e.target.files)}
      />
      {error ? <p className="text-destructive text-sm">{error}</p> : null}
    </div>
  );
}
