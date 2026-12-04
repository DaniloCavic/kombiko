/**
 * Paketi i funkcije po paketu (SPEC 6).
 * Pro funkcije se proveravaju ISKLJUČIVO preko `hasFeature` / `requireFeature`,
 * nikad direktnim `if (plan === "PRO")`.
 *
 * Sprint 0: ključevi funkcija i pravilo pristupa po statusu pretplate.
 * Sprint 5: `getSubscriptionState`, cene, predračuni.
 */

export const FEATURE_KEYS = [
  "priority_matching",
  "featured_badge",
  "advanced_stats",
  "pdf_offers",
  "gallery_30",
] as const;

export type FeatureKey = (typeof FEATURE_KEYS)[number];

export type PlanCode = "BASIC" | "PRO";
export type SubscriptionStatus = "TRIAL" | "ACTIVE" | "GRACE" | "EXPIRED";

export const PLAN_FEATURES: Record<PlanCode, readonly FeatureKey[]> = {
  BASIC: [],
  PRO: FEATURE_KEYS,
};

export type SubscriptionLike = {
  planCode: PlanCode;
  status: SubscriptionStatus;
};

/**
 * Da li firma sa datom pretplatom ima Pro funkciju.
 * - TRIAL: sve Pro funkcije.
 * - ACTIVE / GRACE: funkcije plaćenog paketa.
 * - EXPIRED ili bez pretplate: nijedna.
 */
export function hasFeature(
  subscription: SubscriptionLike | null | undefined,
  feature: FeatureKey,
): boolean {
  if (!subscription) return false;
  switch (subscription.status) {
    case "TRIAL":
      return PLAN_FEATURES.PRO.includes(feature);
    case "ACTIVE":
    case "GRACE":
      return PLAN_FEATURES[subscription.planCode].includes(feature);
    case "EXPIRED":
      return false;
  }
}

/** Da li firma može da dobija nove upite i da se vidi u pretrazi. */
export function isSubscriptionLive(subscription: SubscriptionLike | null | undefined): boolean {
  return (
    !!subscription &&
    (subscription.status === "TRIAL" ||
      subscription.status === "ACTIVE" ||
      subscription.status === "GRACE")
  );
}

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Pretplata pri registraciji firme (SPEC F1, odluka 2.12.2026.):
 * probni period 30 dana sa Pro funkcijama, osim ako je PIB ili telefon već iskoristio probni period –
 * tada EXPIRED odmah, pa firma bira paket.
 */
export function initialSubscription(input: {
  trialAlreadyClaimed: boolean;
  now: Date;
  trialDays: number;
}): { status: SubscriptionStatus; planCode: PlanCode; trialEndsAt: Date } {
  if (input.trialAlreadyClaimed) {
    return { status: "EXPIRED", planCode: "BASIC", trialEndsAt: input.now };
  }
  return {
    status: "TRIAL",
    planCode: "PRO",
    trialEndsAt: new Date(input.now.getTime() + input.trialDays * DAY_MS),
  };
}

// ─────────────────────────── Sprint 5: stanje pretplate i naplata ───────────────────────────

export const PLAN_LABELS: Record<PlanCode, string> = { BASIC: "Osnovni", PRO: "Pro" };
export const STATUS_LABELS: Record<SubscriptionStatus, string> = {
  TRIAL: "Probni period",
  ACTIVE: "Aktivan",
  GRACE: "Istekao – period mirovanja",
  EXPIRED: "Istekao",
};
/** Periodi plaćanja u mesecima (F13). */
export const BILLING_MONTHS = [1, 3, 6, 12] as const;
export type BillingMonths = (typeof BILLING_MONTHS)[number];
/** Podsetnici pred istek (dana pre kraja), od najbližeg. */
export const REMINDER_DAYS = [1, 3, 7] as const;

export type SubscriptionDates = {
  status: SubscriptionStatus;
  trialEndsAt: Date;
  currentPeriodEnd: Date | null;
};

export type SubscriptionState = {
  status: SubscriptionStatus;
  /** Kraj probnog ili plaćenog perioda. */
  endsAt: Date;
  /** Kraj perioda mirovanja (endsAt + graceDays). */
  graceEndsAt: Date;
  /** Dana do kraja perioda (TRIAL/ACTIVE) ili do kraja mirovanja (GRACE); 0 kad je isteklo. */
  daysLeft: number;
};

/**
 * Jedina funkcija koja računa status pretplate (SPEC 6). Cron upisuje rezultat u bazu.
 * TRIAL/ACTIVE do kraja perioda → GRACE `graceDays` dana → EXPIRED.
 * Već istekla pretplata ne vraća se u GRACE (npr. firma kojoj probni period nije odobren);
 * vraća se u ACTIVE tek kad se plati (novi `currentPeriodEnd`).
 */
export function getSubscriptionState(
  sub: SubscriptionDates,
  now: Date,
  graceDays = 7,
): SubscriptionState {
  const endsAt = sub.currentPeriodEnd ?? sub.trialEndsAt;
  const graceEndsAt = new Date(endsAt.getTime() + graceDays * DAY_MS);
  let status: SubscriptionStatus;
  if (now < endsAt) status = sub.currentPeriodEnd ? "ACTIVE" : "TRIAL";
  else if (now < graceEndsAt && sub.status !== "EXPIRED") status = "GRACE";
  else status = "EXPIRED";
  const target = status === "GRACE" ? graceEndsAt : endsAt;
  const daysLeft =
    status === "EXPIRED" ? 0 : Math.max(0, Math.ceil((target.getTime() - now.getTime()) / DAY_MS));
  return { status, endsAt, graceEndsAt, daysLeft };
}

/**
 * Koji podsetnik (7, 3 ili 1 dan) treba poslati danas, ili null.
 * `lastReminderDays` je poslednji poslat (resetuje se na null posle uplate).
 */
export function reminderDue(
  state: SubscriptionState,
  lastReminderDays: number | null,
): (typeof REMINDER_DAYS)[number] | null {
  if (state.status !== "TRIAL" && state.status !== "ACTIVE") return null;
  for (const d of REMINDER_DAYS) {
    if (state.daysLeft <= d) return lastReminderDays !== null && lastReminderDays <= d ? null : d;
  }
  return null;
}

/** Dodaje mesece; kraj meseca se ne preliva (31.01. + 1 mesec → 28/29.02.). */
export function addMonths(date: Date, months: number): Date {
  const d = new Date(date.getTime());
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + months);
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(day, last));
  return d;
}

/** Uplata produžava od kasnijeg od: danas ili kraj tekućeg (probnog ili plaćenog) perioda. */
export function extendPeriodEnd(sub: SubscriptionDates, months: number, now: Date): Date {
  const end = sub.currentPeriodEnd ?? sub.trialEndsAt;
  const base = end > now ? end : now;
  return addMonths(base, months);
}

/** Mesečna cena: broj aktivnih vozila (najmanje 1) × cena paketa po kombiju. */
export function monthlyPriceRsd(vehicleCount: number, pricePerVehicleRsd: number): number {
  return Math.max(1, vehicleCount) * pricePerVehicleRsd;
}

export function quoteRsd(vehicleCount: number, pricePerVehicleRsd: number, months: number) {
  return monthlyPriceRsd(vehicleCount, pricePerVehicleRsd) * months;
}

/**
 * Admin poklanja ili ručno produžava dane (A3). Probni period se produžava kao probni,
 * plaćeni kao plaćeni; računa se od kasnijeg od: danas ili kraj perioda.
 */
export function extendByDays(
  sub: SubscriptionDates,
  days: number,
  now: Date,
): { trialEndsAt: Date; currentPeriodEnd: Date | null } {
  const end = sub.currentPeriodEnd ?? sub.trialEndsAt;
  const base = end > now ? end : now;
  const next = new Date(base.getTime() + days * DAY_MS);
  return sub.currentPeriodEnd
    ? { trialEndsAt: sub.trialEndsAt, currentPeriodEnd: next }
    : { trialEndsAt: next, currentPeriodEnd: null };
}

/**
 * Koliko kombija sme da bude aktivno (doplata za kombije, odluka 4.12.2026.):
 * u plaćenom periodu onoliko koliko je plaćeno; u probnom periodu bez ograničenja.
 * Posle isteka novi predračun obuhvata sve aktivne kombije, pa ni tada nema ograničenja.
 */
export function vehicleLimit(
  state: Pick<SubscriptionState, "status">,
  billedVehicleCount: number,
): number | null {
  return state.status === "ACTIVE" ? Math.max(1, billedVehicleCount) : null;
}

/** Dana do kraja plaćenog perioda (zaokruženo naviše, najmanje 1). */
export function daysUntil(end: Date, now: Date): number {
  return Math.max(1, Math.ceil((end.getTime() - now.getTime()) / DAY_MS));
}

/** Doplata za dodatne kombije do kraja perioda: kombiji × cena × dana / 30, zaokruženo na dinar. */
export function topUpRsd(extraVehicles: number, pricePerVehicleRsd: number, days: number): number {
  return Math.round((extraVehicles * pricePerVehicleRsd * days) / 30);
}
