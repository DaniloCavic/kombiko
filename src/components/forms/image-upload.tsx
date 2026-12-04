"use client";

import { ImagePlus, Loader2, X } from "lucide-react";
import { useRef, useState } from "react";

import { publicFileUrl, receiptUrl } from "@/lib/files";
import { resizeImage } from "@/lib/image-resize";
import { cn } from "@/lib/utils";

type Purpose = "logo" | "cover" | "gallery" | "vehicle" | "receipt";

/**
 * Otpremanje slika firme: smanjuje sliku na telefonu, šalje na /api/upload i vraća ključeve.
 * `max = 1` za logo i naslovnu sliku.
 */
export function ImageUpload({
  companyId,
  purpose,
  value,
  onChange,
  max,
  aspect = "square",
  label = "Dodaj sliku",
}: {
  companyId: string;
  purpose: Purpose;
  value: string[];
  onChange: (keys: string[]) => void;
  max: number;
  aspect?: "square" | "wide";
  label?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(0);
  const [error, setError] = useState<string | null>(null);

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setError(null);
    const room = Math.max(0, max - value.length);
    const chosen = Array.from(files).slice(0, max === 1 ? 1 : room);
    if (chosen.length === 0) {
      setError(`Najviše ${max} slika.`);
      return;
    }
    setBusy(chosen.length);
    const added: string[] = [];
    for (const file of chosen) {
      try {
        const blob = await resizeImage(file);
        const form = new FormData();
        form.set("companyId", companyId);
        form.set("purpose", purpose);
        form.set("file", blob, "slika");
        const res = await fetch("/api/upload", { method: "POST", body: form });
        const json = (await res.json().catch(() => ({}))) as { key?: string; error?: string };
        if (!res.ok || !json.key) throw new Error(json.error ?? "Slika nije sačuvana.");
        added.push(json.key);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Slika nije sačuvana. Pokušajte ponovo.");
      } finally {
        setBusy((b) => b - 1);
      }
    }
    if (added.length) onChange(max === 1 ? added.slice(-1) : [...value, ...added].slice(0, max));
    if (input.current) input.current.value = "";
  }

  const box = aspect === "wide" ? "aspect-[3/1] w-full" : "aspect-square w-24 sm:w-28";
  const canAdd = max === 1 || value.length < max;

  return (
    <div className="grid gap-2">
      <div className={cn("flex flex-wrap gap-2", aspect === "wide" && "block")}>
        {value.map((key) => (
          <div key={key} className={cn("bg-muted relative overflow-hidden rounded-lg border", box)}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={purpose === "receipt" ? receiptUrl(key) : publicFileUrl(key)!}
              alt="" className="size-full object-cover" />
            <button
              type="button"
              onClick={() => onChange(value.filter((k) => k !== key))}
              className="absolute top-1 right-1 rounded-full bg-black/60 p-1 text-white"
              aria-label="Ukloni sliku"
            >
              <X className="size-4" aria-hidden />
            </button>
          </div>
        ))}
        {canAdd && !(max === 1 && value.length === 1) ? (
          <button
            type="button"
            onClick={() => input.current?.click()}
            disabled={busy > 0}
            className={cn(
              "text-muted-foreground hover:border-brand hover:text-brand flex flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed text-xs",
              box,
            )}
          >
            {busy > 0 ? (
              <Loader2 className="size-5 animate-spin" aria-hidden />
            ) : (
              <ImagePlus className="size-5" aria-hidden />
            )}
            <span>{busy > 0 ? "Šaljem…" : label}</span>
          </button>
        ) : null}
      </div>
      {max === 1 && value.length === 1 ? (
        <button
          type="button"
          className="text-brand w-fit text-sm underline"
          onClick={() => input.current?.click()}
        >
          Zameni sliku
        </button>
      ) : null}
      {max > 1 ? (
        <p className="text-muted-foreground text-xs">
          {value.length} / {max} slika
        </p>
      ) : null}
      {error ? <p className="text-destructive text-sm">{error}</p> : null}
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple={max > 1}
        hidden
        onChange={(e) => upload(e.target.files)}
      />
    </div>
  );
}
