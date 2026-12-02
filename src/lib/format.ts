/** Prikaz novca i datuma (CLAUDE.md: „12.500 din", „15 €", „dd.MM.yyyy.", Europe/Belgrade). */

export const TIME_ZONE = "Europe/Belgrade";

function groupThousands(n: number): string {
  const sign = n < 0 ? "-" : "";
  return sign + String(Math.abs(Math.trunc(n))).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

/** 12500 → „12.500 din" */
export function formatRsd(amount: number): string {
  return `${groupThousands(Math.round(amount))} din`;
}

/** 1500 (evro-centi) → „15 €", 1550 → „15,50 €" */
export function formatEurCents(cents: number): string {
  const whole = Math.trunc(cents / 100);
  const rest = Math.abs(cents % 100);
  return rest === 0
    ? `${groupThousands(whole)} €`
    : `${groupThousands(whole)},${String(rest).padStart(2, "0")} €`;
}

const dateParts = new Intl.DateTimeFormat("en-GB", {
  timeZone: TIME_ZONE,
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

/** Datum → „09.12.2026." po beogradskom vremenu. */
export function formatDate(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  const parts = Object.fromEntries(dateParts.formatToParts(d).map((p) => [p.type, p.value]));
  return `${parts.day}.${parts.month}.${parts.year}.`;
}

/**
 * Datum sačuvan kao `@db.Date` (ponoć UTC) → „09.12.2026.", bez pomeranja zone.
 * Koristiti za datume bez vremena (istek dokumenta, datum prevoza).
 */
export function formatDateOnly(date: Date | string): string {
  const iso = (typeof date === "string" ? new Date(date) : date).toISOString().slice(0, 10);
  const [y, m, d] = iso.split("-");
  return `${d}.${m}.${y}.`;
}

/** `@db.Date` → „2026-12-09" za <input type="date">. */
export function toDateInputValue(date: Date | string | null | undefined): string {
  if (!date) return "";
  return (typeof date === "string" ? new Date(date) : date).toISOString().slice(0, 10);
}

/** „2026-12-09" → Date u ponoć UTC (za `@db.Date`). */
export function fromDateInputValue(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}
