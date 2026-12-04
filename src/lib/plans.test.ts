import { describe, expect, it } from "vitest";

import {
  daysUntil,
  topUpRsd,
  vehicleLimit,
  extendByDays,
  addMonths,
  extendPeriodEnd,
  FEATURE_KEYS,
  getSubscriptionState,
  hasFeature,
  initialSubscription,
  isSubscriptionLive,
  monthlyPriceRsd,
  quoteRsd,
  reminderDue,
} from "./plans";

describe("hasFeature", () => {
  it("bez pretplate nema Pro funkcija", () => {
    expect(hasFeature(null, "advanced_stats")).toBe(false);
    expect(hasFeature(undefined, "pdf_offers")).toBe(false);
  });

  it("TRIAL ima sve Pro funkcije bez obzira na plan", () => {
    for (const feature of FEATURE_KEYS) {
      expect(hasFeature({ planCode: "BASIC", status: "TRIAL" }, feature)).toBe(true);
      expect(hasFeature({ planCode: "PRO", status: "TRIAL" }, feature)).toBe(true);
    }
  });

  it("aktivan Pro ima sve Pro funkcije, i u GRACE periodu", () => {
    for (const feature of FEATURE_KEYS) {
      expect(hasFeature({ planCode: "PRO", status: "ACTIVE" }, feature)).toBe(true);
      expect(hasFeature({ planCode: "PRO", status: "GRACE" }, feature)).toBe(true);
    }
  });

  it("Osnovni paket nema Pro funkcije", () => {
    for (const feature of FEATURE_KEYS) {
      expect(hasFeature({ planCode: "BASIC", status: "ACTIVE" }, feature)).toBe(false);
    }
  });

  it("EXPIRED nema Pro funkcije ni na Pro planu", () => {
    for (const feature of FEATURE_KEYS) {
      expect(hasFeature({ planCode: "PRO", status: "EXPIRED" }, feature)).toBe(false);
    }
  });
});

describe("isSubscriptionLive", () => {
  it("TRIAL, ACTIVE i GRACE su aktivne; EXPIRED i bez pretplate nisu", () => {
    expect(isSubscriptionLive({ planCode: "PRO", status: "TRIAL" })).toBe(true);
    expect(isSubscriptionLive({ planCode: "BASIC", status: "ACTIVE" })).toBe(true);
    expect(isSubscriptionLive({ planCode: "BASIC", status: "GRACE" })).toBe(true);
    expect(isSubscriptionLive({ planCode: "PRO", status: "EXPIRED" })).toBe(false);
    expect(isSubscriptionLive(null)).toBe(false);
  });
});

describe("initialSubscription", () => {
  const now = new Date("2026-12-03T10:00:00Z");

  it("nova firma dobija 30 dana probnog perioda na Pro paketu", () => {
    expect(initialSubscription({ trialAlreadyClaimed: false, now, trialDays: 30 })).toEqual({
      status: "TRIAL",
      planCode: "PRO",
      trialEndsAt: new Date("2027-01-02T10:00:00Z"),
    });
  });

  it("ako je probni period već iskorišćen: EXPIRED odmah", () => {
    expect(initialSubscription({ trialAlreadyClaimed: true, now, trialDays: 30 })).toEqual({
      status: "EXPIRED",
      planCode: "BASIC",
      trialEndsAt: now,
    });
  });
});

describe("getSubscriptionState", () => {
  const day = 24 * 60 * 60 * 1000;
  const now = new Date("2026-12-10T08:00:00Z");
  const at = (days: number) => new Date(now.getTime() + days * day);

  it("probni period traje do kraja, pa 7 dana mirovanja, pa istek", () => {
    const trial = { status: "TRIAL" as const, trialEndsAt: at(5), currentPeriodEnd: null };
    expect(getSubscriptionState(trial, now)).toMatchObject({ status: "TRIAL", daysLeft: 5 });
    expect(getSubscriptionState(trial, at(5))).toMatchObject({ status: "GRACE", daysLeft: 7 });
    expect(getSubscriptionState(trial, at(11.5))).toMatchObject({ status: "GRACE", daysLeft: 1 });
    expect(getSubscriptionState(trial, at(12))).toMatchObject({ status: "EXPIRED", daysLeft: 0 });
  });

  it("plaćen paket: ACTIVE do kraja perioda, pa GRACE i EXPIRED", () => {
    const sub = { status: "ACTIVE" as const, trialEndsAt: at(-100), currentPeriodEnd: at(30) };
    expect(getSubscriptionState(sub, now).status).toBe("ACTIVE");
    expect(getSubscriptionState(sub, at(31)).status).toBe("GRACE");
    expect(getSubscriptionState(sub, at(40)).status).toBe("EXPIRED");
  });

  it("istekla firma ostaje istekla dok ne plati; uplata vraća ACTIVE", () => {
    const noTrial = { status: "EXPIRED" as const, trialEndsAt: now, currentPeriodEnd: null };
    expect(getSubscriptionState(noTrial, at(1)).status).toBe("EXPIRED");
    const paid = { ...noTrial, currentPeriodEnd: at(30) };
    expect(getSubscriptionState(paid, at(1)).status).toBe("ACTIVE");
  });

  it("period mirovanja se podešava", () => {
    const trial = { status: "TRIAL" as const, trialEndsAt: now, currentPeriodEnd: null };
    expect(getSubscriptionState(trial, at(2), 3).status).toBe("GRACE");
    expect(getSubscriptionState(trial, at(3), 3).status).toBe("EXPIRED");
  });
});

describe("reminderDue", () => {
  const state = (daysLeft: number, status: "TRIAL" | "ACTIVE" | "GRACE" = "TRIAL") => ({
    status,
    daysLeft,
    endsAt: new Date(),
    graceEndsAt: new Date(),
  });
  it("7, 3 i 1 dan pre isteka, svaki jednom", () => {
    expect(reminderDue(state(10), null)).toBeNull();
    expect(reminderDue(state(7), null)).toBe(7);
    expect(reminderDue(state(6), 7)).toBeNull();
    expect(reminderDue(state(3), 7)).toBe(3);
    expect(reminderDue(state(2), 3)).toBeNull();
    expect(reminderDue(state(1), 3)).toBe(1);
    expect(reminderDue(state(1), 1)).toBeNull();
  });
  it("propušten podsetnik: šalje se najbliži", () => {
    expect(reminderDue(state(2), null)).toBe(3);
  });
  it("u periodu mirovanja nema podsetnika pred istek", () => {
    expect(reminderDue(state(5, "GRACE"), null)).toBeNull();
  });
});

describe("naplata", () => {
  it("addMonths ne preliva kraj meseca", () => {
    expect(addMonths(new Date("2027-01-31T10:00:00Z"), 1).toISOString()).toBe(
      "2027-02-28T10:00:00.000Z",
    );
    expect(addMonths(new Date("2026-12-15T00:00:00Z"), 12).toISOString()).toBe(
      "2027-12-15T00:00:00.000Z",
    );
  });

  it("produženje od kasnijeg: danas ili kraj perioda", () => {
    const now = new Date("2026-12-10T00:00:00Z");
    const inTrial = {
      status: "TRIAL" as const,
      trialEndsAt: new Date("2026-12-20T00:00:00Z"),
      currentPeriodEnd: null,
    };
    expect(extendPeriodEnd(inTrial, 1, now).toISOString()).toBe("2027-01-20T00:00:00.000Z");
    const expired = { ...inTrial, status: "EXPIRED" as const, trialEndsAt: new Date("2026-10-01") };
    expect(extendPeriodEnd(expired, 3, now).toISOString()).toBe("2027-03-10T00:00:00.000Z");
  });

  it("cena: vozila (najmanje 1) × cena × meseci", () => {
    expect(monthlyPriceRsd(0, 600)).toBe(600);
    expect(monthlyPriceRsd(3, 1600)).toBe(4800);
    expect(quoteRsd(2, 600, 6)).toBe(7200);
  });
});

describe("extendByDays", () => {
  const now = new Date("2026-12-04T10:00:00Z");
  const d = (iso: string) => new Date(iso);
  it("produžava probni period kao probni", () => {
    const r = extendByDays(
      { status: "TRIAL", trialEndsAt: d("2026-12-10T10:00:00Z"), currentPeriodEnd: null },
      10,
      now,
    );
    expect(r).toEqual({ trialEndsAt: d("2026-12-20T10:00:00Z"), currentPeriodEnd: null });
  });
  it("produžava plaćeni period", () => {
    const r = extendByDays(
      {
        status: "ACTIVE",
        trialEndsAt: d("2026-10-01T00:00:00Z"),
        currentPeriodEnd: d("2026-12-31T00:00:00Z"),
      },
      7,
      now,
    );
    expect(r.currentPeriodEnd).toEqual(d("2027-01-07T00:00:00Z"));
  });
  it("istekao paket računa od danas", () => {
    const r = extendByDays(
      { status: "EXPIRED", trialEndsAt: d("2026-11-01T00:00:00Z"), currentPeriodEnd: null },
      3,
      now,
    );
    expect(r.trialEndsAt).toEqual(d("2026-12-07T10:00:00Z"));
  });
});

describe("doplata za kombije", () => {
  it("ograničenje samo u plaćenom periodu", () => {
    expect(vehicleLimit({ status: "ACTIVE" }, 2)).toBe(2);
    expect(vehicleLimit({ status: "ACTIVE" }, 0)).toBe(1);
    expect(vehicleLimit({ status: "TRIAL" }, 1)).toBeNull();
    expect(vehicleLimit({ status: "GRACE" }, 1)).toBeNull();
    expect(vehicleLimit({ status: "EXPIRED" }, 1)).toBeNull();
  });
  it("dana do kraja perioda", () => {
    const now = new Date("2026-12-04T10:00:00Z");
    expect(daysUntil(new Date("2026-12-19T10:00:00Z"), now)).toBe(15);
    expect(daysUntil(new Date("2026-12-04T11:00:00Z"), now)).toBe(1);
    expect(daysUntil(new Date("2026-12-01T00:00:00Z"), now)).toBe(1);
  });
  it("iznos doplate srazmerno danima", () => {
    expect(topUpRsd(1, 600, 30)).toBe(600);
    expect(topUpRsd(2, 1600, 15)).toBe(1600);
    expect(topUpRsd(1, 600, 7)).toBe(140);
  });
});
