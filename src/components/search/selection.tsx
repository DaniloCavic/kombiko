"use client";

import { Check, Plus, Send, X } from "lucide-react";
import Link from "next/link";
import { useSyncExternalStore } from "react";

import { Button } from "@/components/ui/button";
import { plural } from "@/lib/format";
import { cn } from "@/lib/utils";

/** Najviše firmi u jednom upitu sa izborom („Dodaj u upit“). */
export const MAX_SELECTED = 10;
const KEY = "kombiko_izbor_firmi";

type Picked = { slug: string; name: string };

// Mali spoljni „store“ u sessionStorage: izbor ostaje pri promeni filtera i stranica pretrage.
const listeners = new Set<() => void>();
let cache: Picked[] | null = null;
const EMPTY: Picked[] = [];

function read(): Picked[] {
  if (cache) return cache;
  try {
    const raw = sessionStorage.getItem(KEY);
    cache = raw ? (JSON.parse(raw) as Picked[]).slice(0, MAX_SELECTED) : [];
  } catch {
    cache = [];
  }
  return cache;
}

function write(next: Picked[]) {
  cache = next;
  try {
    sessionStorage.setItem(KEY, JSON.stringify(next));
  } catch {}
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

/** Posle poslatog upita izbor se briše. */
export function clearSelection() {
  write([]);
}

export function useSelection() {
  const picked = useSyncExternalStore(subscribe, read, () => EMPTY);
  return {
    picked,
    has: (slug: string) => picked.some((p) => p.slug === slug),
    toggle: (p: Picked) =>
      write(
        picked.some((x) => x.slug === p.slug)
          ? picked.filter((x) => x.slug !== p.slug)
          : [...picked, p].slice(0, MAX_SELECTED),
      ),
    clear: () => write([]),
  };
}

/** Dugme na kartici firme. */
export function AddToRequest({ slug, name }: Picked) {
  const { has, toggle, picked } = useSelection();
  const on = has(slug);
  const full = !on && picked.length >= MAX_SELECTED;
  return (
    <Button
      type="button"
      size="sm"
      variant={on ? "secondary" : "outline"}
      aria-pressed={on}
      disabled={full}
      onClick={() => toggle({ slug, name })}
      title={full ? `Najviše ${MAX_SELECTED} firmi u jednom upitu` : undefined}
    >
      {on ? <Check aria-hidden /> : <Plus aria-hidden />}
      {on ? "U upitu" : "Dodaj u upit"}
    </Button>
  );
}

/** Traka na dnu: izabrane firme i „Zatraži ponude“. */
export function SelectionBar({ date, service }: { date?: string; service?: string }) {
  const { picked, clear, toggle } = useSelection();
  if (picked.length === 0) return null;
  const q = new URLSearchParams({ firme: picked.map((p) => p.slug).join(",") });
  if (date) q.set("datum", date);
  if (service) q.set("usluga", service);
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t bg-white/95 shadow-[0_-4px_12px_rgba(0,0,0,.08)] backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-2 px-4 py-3">
        <p className="text-sm font-medium">
          Izabrano: {picked.length} {plural(picked.length, ["firma", "firme", "firmi"])}
        </p>
        <ul className="hidden min-w-0 flex-1 flex-wrap gap-1 sm:flex">
          {picked.map((p) => (
            <li key={p.slug}>
              <button
                type="button"
                onClick={() => toggle(p)}
                className="bg-brand-surface text-brand inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs"
                aria-label={`Ukloni ${p.name}`}
              >
                {p.name} <X className="size-3" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
        <div className="ml-auto flex gap-2">
          <Button type="button" variant="ghost" size="sm" onClick={clear}>
            Poništi
          </Button>
          <Button asChild size="sm" className={cn("gap-1")}>
            <Link href={`/zatrazi-ponudu?${q}`}>
              <Send aria-hidden /> Zatraži ponude
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
