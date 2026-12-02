import { describe, expect, it } from "vitest";

import { FEATURE_KEYS, hasFeature, initialSubscription, isSubscriptionLive } from "./plans";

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
