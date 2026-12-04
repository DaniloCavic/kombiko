/** Poslovi (F7): statusi, razlozi otkazivanja, nedelja i redosled dana. Čiste funkcije. */
import { addDays } from "./format";

export const JOB_STATUS_LABELS = {
  SCHEDULED: "Zakazan",
  IN_PROGRESS: "U toku",
  DONE: "Završen",
  CANCELLED: "Otkazan",
} as const;
export type JobStatusKey = keyof typeof JOB_STATUS_LABELS;

export const CANCEL_REASONS = [
  { key: "CLIENT_NO_SHOW", label: "Klijent nije bio na adresi", client: true },
  { key: "CLIENT_LAST_MINUTE", label: "Klijent otkazao u poslednji čas", client: true },
  { key: "COMPANY", label: "Firma otkazala", client: false },
  { key: "CHANGED_AGREEMENT", label: "Dogovoreno drugačije", client: false },
] as const;
export type CancelReasonKey = (typeof CANCEL_REASONS)[number]["key"];
export const CLIENT_CANCEL_REASONS = CANCEL_REASONS.filter((r) => r.client).map((r) => r.key);

export function cancelReasonLabel(key: string | null | undefined): string {
  return CANCEL_REASONS.find((r) => r.key === key)?.label ?? "";
}

export const PAYMENT_METHODS = [
  { key: "CASH", label: "Gotovina" },
  { key: "BANK_TRANSFER", label: "Uplata na račun" },
  { key: "OTHER", label: "Drugo" },
] as const;
export type PaymentMethodKey = (typeof PAYMENT_METHODS)[number]["key"];

export function paymentMethodLabel(key: string | null | undefined): string {
  return PAYMENT_METHODS.find((m) => m.key === key)?.label ?? "";
}

export type JobAction = "start" | "complete" | "cancel" | "edit";

/** Dozvoljeni prelazi: SCHEDULED → IN_PROGRESS → DONE; otkazivanje i izmena dok posao nije gotov. */
export function canDo(status: JobStatusKey, action: JobAction): boolean {
  switch (action) {
    case "start":
      return status === "SCHEDULED";
    case "complete":
    case "cancel":
    case "edit":
      return status === "SCHEDULED" || status === "IN_PROGRESS";
  }
}

/** Ponedeljak nedelje kojoj datum pripada („yyyy-mm-dd“). */
export function weekStart(date: string): string {
  const day = new Date(`${date}T12:00:00Z`).getUTCDay(); // 0 = nedelja
  return addDays(date, day === 0 ? -6 : 1 - day);
}

/** Sedam dana nedelje (pon–ned) za datum. */
export function weekDays(date: string): string[] {
  const start = weekStart(date);
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

export const WEEKDAY_SHORT = ["Pon", "Uto", "Sre", "Čet", "Pet", "Sub", "Ned"] as const;
const WEEKDAY_LONG = [
  "Nedelja",
  "Ponedeljak",
  "Utorak",
  "Sreda",
  "Četvrtak",
  "Petak",
  "Subota",
] as const;

export function weekdayName(date: string): string {
  return WEEKDAY_LONG[new Date(`${date}T12:00:00Z`).getUTCDay()];
}

/** Redosled u planu dana: po vremenu, poslovi bez vremena na kraju, pa po redosledu dodavanja. */
export function sortDayJobs<T extends { time: string | null; createdAt: Date }>(jobs: T[]): T[] {
  return [...jobs].sort((a, b) => {
    if (a.time !== b.time) {
      if (!a.time) return 1;
      if (!b.time) return -1;
      return a.time.localeCompare(b.time);
    }
    return a.createdAt.getTime() - b.createdAt.getTime();
  });
}

/** „Klijent otkazao u poslednji čas“ ima smisla samo manje od 24 h pre termina. */
export function isWithin24h(date: string, time: string | null, now: Date): boolean {
  // Termin po beogradskom vremenu; bez vremena računamo 08:00. Zimi/leti greška od sat vremena je prihvatljiva.
  const start = new Date(`${date}T${time ?? "08:00"}:00+01:00`);
  return start.getTime() - now.getTime() < 24 * 60 * 60 * 1000;
}

export type JobAddress = { kind: "PICKUP" | "STOP" | "DROPOFF"; address: string };

/** Adrese posla: iz upita (ako postoji) ili ručno upisane. */
export function jobAddresses(job: {
  addresses: unknown;
  request?: { addresses: { kind: JobAddress["kind"]; address: string }[] } | null;
}): JobAddress[] {
  if (job.request?.addresses.length) {
    return job.request.addresses.map((a) => ({ kind: a.kind, address: a.address }));
  }
  return Array.isArray(job.addresses) ? (job.addresses as JobAddress[]) : [];
}

export const ADDRESS_KIND_LABELS = {
  PICKUP: "Preuzimanje",
  STOP: "Usputna",
  DROPOFF: "Dostava",
} as const;

/** Link za navigaciju (Google Maps radi i na Androidu i na iPhone-u). */
export function navigationUrl(address: string): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address)}`;
}

const toMinutes = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
};

/**
 * Poslovi istog kombija (ili vozača) istog dana koji su blizu po vremenu (podrazumevano ±3 h).
 * Posao bez vremena se uvek smatra blizu. Služi za upozorenje u planu, ne za zabranu –
 * prava brava je pri „Krenuo“ (jedan posao u toku po kombiju).
 */
export function nearbyJobs<T extends { time: string | null }>(
  time: string | null,
  others: T[],
  windowMin = 180,
): T[] {
  return others.filter(
    (o) =>
      time === null || o.time === null || Math.abs(toMinutes(time) - toMinutes(o.time)) < windowMin,
  );
}
