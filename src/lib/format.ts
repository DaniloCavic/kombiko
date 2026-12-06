/** Prikaz novca i datuma (CLAUDE.md: „12.500 din", „dd.MM.yyyy.", Europe/Belgrade). */

export const TIME_ZONE = "Europe/Belgrade";

function groupThousands(n: number): string {
  const sign = n < 0 ? "-" : "";
  return sign + String(Math.abs(Math.trunc(n))).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

/** 12500 → „12.500 din" */
export function formatRsd(amount: number): string {
  return `${groupThousands(Math.round(amount))} din`;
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

const timeParts = new Intl.DateTimeFormat("en-GB", {
  timeZone: TIME_ZONE,
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** Trenutak → „09:05" po beogradskom vremenu. */
export function formatTime(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return timeParts.format(d);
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

/** Današnji datum u Beogradu kao „yyyy-mm-dd". */
export function todayInBelgrade(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/** „yyyy-mm-dd" + n dana. */
export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/**
 * Srpska množina: plural(1, ["firma","firme","firmi"]) → „firma“, 3 → „firme“, 5 i 11–14 → „firmi“.
 */
export function plural(n: number, forms: [one: string, few: string, many: string]): string {
  const abs = Math.abs(Math.trunc(n));
  const mod10 = abs % 10;
  const mod100 = abs % 100;
  if (mod10 === 1 && mod100 !== 11) return forms[0];
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return forms[1];
  return forms[2];
}
