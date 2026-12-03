"use client";

import { Camera, Loader2, X } from "lucide-react";
import { useRef, useState } from "react";

import { NativeSelect } from "@/components/forms/controls";
import { Input } from "@/components/ui/input";
import { resizeImage } from "@/lib/image-resize";
import { PHOTO_CATEGORIES } from "@/lib/items";
import { MAX_PHOTOS } from "@/lib/validation/request";

export type RequestPhoto = { key: string; category: string; note?: string; preview?: string };

/** Slike upita: smanjuju se na telefonu i idu u privatni deo bucket-a (vide ih samo klijent i firme). */
export function RequestPhotos({
  draftId,
  value,
  onChange,
}: {
  draftId: string;
  value: RequestPhoto[];
  onChange: (v: RequestPhoto[]) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(0);
  const [error, setError] = useState<string | null>(null);

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setError(null);
    const chosen = Array.from(files).slice(0, MAX_PHOTOS - value.length);
    setBusy(chosen.length);
    const added: RequestPhoto[] = [];
    for (const file of chosen) {
      try {
        const blob = await resizeImage(file);
        const form = new FormData();
        form.set("draftId", draftId);
        form.set("file", blob, "slika");
        const res = await fetch("/api/upload/request", { method: "POST", body: form });
        const json = (await res.json().catch(() => ({}))) as { key?: string; error?: string };
        if (!res.ok || !json.key) throw new Error(json.error ?? "Slika nije sačuvana.");
        added.push({
          key: json.key,
          category: "OTHER",
          note: "",
          preview: URL.createObjectURL(blob),
        });
      } catch (e) {
        setError(e instanceof Error ? e.message : "Slika nije sačuvana.");
      } finally {
        setBusy((b) => b - 1);
      }
    }
    if (added.length) onChange([...value, ...added]);
    if (input.current) input.current.value = "";
  }

  const update = (i: number, patch: Partial<RequestPhoto>) =>
    onChange(value.map((p, j) => (j === i ? { ...p, ...patch } : p)));

  return (
    <div className="grid gap-3">
      <p className="text-muted-foreground text-sm">
        Slike pomažu firmi da da tačnu cenu: <b>prilaz i ulaz</b>, <b>stepenište</b>,{" "}
        <b>krupne stvari</b>, <b>lomljive i dragocene stvari</b>. Vide ih samo firme kojima šaljete
        upit.
      </p>
      {value.length ? (
        <ul className="grid gap-2">
          {value.map((p, i) => (
            <li
              key={p.key}
              className="grid grid-cols-[4.5rem_1fr_auto] items-start gap-2 rounded-lg border p-2"
            >
              {p.preview ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={p.preview} alt="" className="size-[4.5rem] rounded-md object-cover" />
              ) : (
                <div className="bg-muted size-[4.5rem] rounded-md" />
              )}
              <div className="grid gap-1">
                <NativeSelect
                  aria-label="Šta je na slici"
                  value={p.category}
                  onChange={(e) => update(i, { category: e.target.value })}
                  className="h-9"
                >
                  {PHOTO_CATEGORIES.map((c) => (
                    <option key={c.key} value={c.key}>
                      {c.label}
                    </option>
                  ))}
                </NativeSelect>
                <Input
                  className="h-9"
                  placeholder="Napomena (npr. ormar se ne rasklapa)"
                  value={p.note ?? ""}
                  maxLength={200}
                  onChange={(e) => update(i, { note: e.target.value })}
                />
              </div>
              <button
                type="button"
                onClick={() => onChange(value.filter((_, j) => j !== i))}
                className="text-muted-foreground p-1"
                aria-label="Ukloni sliku"
              >
                <X className="size-5" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {value.length < MAX_PHOTOS ? (
        <button
          type="button"
          onClick={() => input.current?.click()}
          disabled={busy > 0}
          className="text-muted-foreground hover:border-brand hover:text-brand flex items-center justify-center gap-2 rounded-lg border-2 border-dashed p-4 text-sm"
        >
          {busy > 0 ? (
            <Loader2 className="size-5 animate-spin" aria-hidden />
          ) : (
            <Camera className="size-5" aria-hidden />
          )}
          {busy > 0 ? "Šaljem slike…" : `Dodaj slike (${value.length}/${MAX_PHOTOS})`}
        </button>
      ) : null}
      {error ? <p className="text-destructive text-sm">{error}</p> : null}
      <input
        ref={input}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => upload(e.target.files)}
      />
    </div>
  );
}
