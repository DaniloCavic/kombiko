/**
 * Pouzdanost firme (K9) i prosek ocena. Čiste funkcije – podaci dolaze iz baze.
 * Računa se poslednjih 12 meseci; uklonjene prijave (DISMISSED / sakrivena ocena) se ne broje,
 * a osporene (spor u toku) se broje uz oznaku „Osporeno, čeka odluku“.
 */
import { plural } from "./format";

export const RELIABILITY_MONTHS = 12;

export type ReliabilityCase = {
  kind: IncidentKindKey;
  status: "OPEN" | "CONFIRMED" | "DISMISSED";
  disputed: boolean;
};
export type DamageCase = { disputed: boolean };
export type IncidentKindKey =
  "CLIENT_NO_SHOW" | "CLIENT_LATE_CANCEL" | "COMPANY_NO_SHOW" | "COMPANY_LATE_CANCEL";

export const INCIDENT_LABELS: Record<IncidentKindKey, string> = {
  CLIENT_NO_SHOW: "Klijent nije bio na adresi",
  CLIENT_LATE_CANCEL: "Klijent otkazao u poslednji čas",
  COMPANY_NO_SHOW: "Firma nije došla",
  COMPANY_LATE_CANCEL: "Firma otkazala posao",
};

export type Reliability = {
  completedJobs: number;
  damage: number;
  damageDisputed: number;
  companyCancels: number;
  companyCancelsDisputed: number;
  clientCancels: number;
};

export function computeReliability(input: {
  completedJobs: number;
  damages: DamageCase[];
  incidents: ReliabilityCase[];
}): Reliability {
  const counted = input.incidents.filter((i) => i.status !== "DISMISSED");
  const company = counted.filter((i) => i.kind.startsWith("COMPANY_"));
  return {
    completedJobs: input.completedJobs,
    damage: input.damages.length,
    damageDisputed: input.damages.filter((d) => d.disputed).length,
    companyCancels: company.length,
    companyCancelsDisputed: company.filter((i) => i.disputed).length,
    clientCancels: counted.filter((i) => i.kind.startsWith("CLIENT_")).length,
  };
}

/** Kratke rečenice za profil i ponude; „bez prijava“ kad je čisto. */
export function reliabilityLines(
  r: Reliability,
): { text: string; tone: "good" | "warn" | "neutral"; note?: string }[] {
  const lines: { text: string; tone: "good" | "warn" | "neutral"; note?: string }[] = [];
  lines.push({
    text: r.completedJobs
      ? `${r.completedJobs} ${plural(r.completedJobs, ["završen posao", "završena posla", "završenih poslova"])} preko Kombika`
      : "Još nema završenih poslova preko Kombika",
    tone: r.completedJobs ? "good" : "neutral",
  });
  lines.push(
    r.damage
      ? {
          text: `${r.damage} ${plural(r.damage, ["prijavljeno oštećenje", "prijavljena oštećenja", "prijavljenih oštećenja"])}`,
          tone: "warn",
          note: r.damageDisputed ? `${r.damageDisputed} osporeno, čeka odluku` : undefined,
        }
      : { text: "Bez prijavljenih oštećenja", tone: "good" },
  );
  lines.push(
    r.companyCancels
      ? {
          text: `Firma nije došla ili otkazala posao: ${r.companyCancels}`,
          tone: "warn",
          note: r.companyCancelsDisputed
            ? `${r.companyCancelsDisputed} osporeno, čeka odluku`
            : undefined,
        }
      : { text: "Nijedno otkazivanje od strane firme", tone: "good" },
  );
  if (r.clientCancels) {
    lines.push({
      text: `${r.clientCancels} ${plural(r.clientCancels, ["posao otkazao klijent", "posla otkazali klijenti", "poslova otkazali klijenti"])}`,
      tone: "neutral",
    });
  }
  return lines;
}

/** Prosek ocena (zaokružen na 2 decimale) i broj – samo vidljive ocene. */
export function ratingStats(ratings: number[]): { avg: number; count: number } {
  if (!ratings.length) return { avg: 0, count: 0 };
  return {
    avg: Math.round((ratings.reduce((s, r) => s + r, 0) / ratings.length) * 100) / 100,
    count: ratings.length,
  };
}

/** Prijava „firma nije došla“ ima smisla tek kad prođe dogovoreno vreme (bez vremena: od podneva). */
export function appointmentPassed(date: string, time: string | null, now: Date): boolean {
  return new Date(`${date}T${time ?? "12:00"}:00+01:00`).getTime() <= now.getTime();
}

export const DISPUTE_REASONS = [
  { key: "fake", label: "Lažna ocena ili nije naš klijent" },
  { key: "offensive", label: "Uvredljiv sadržaj" },
  { key: "personal", label: "Sadrži lične podatke" },
  { key: "damage_untrue", label: "Prijava oštećenja nije tačna" },
  { key: "incident_untrue", label: "Prijava nije tačna (došli smo / nismo otkazali)" },
  { key: "other", label: "Drugo" },
] as const;
export type DisputeReasonKey = (typeof DISPUTE_REASONS)[number]["key"];

export function disputeReasonLabel(key: string): string {
  return (
    DISPUTE_REASONS.find((r) => r.key === key)?.label ??
    (key === "client_objection" ? "Prigovor klijenta" : key)
  );
}
