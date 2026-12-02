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
