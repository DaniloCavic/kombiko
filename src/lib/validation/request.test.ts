import { describe, expect, it } from "vitest";

import {
  isDraftPhotoKey,
  requestSchema,
  stepAddressesSchema,
  stepItemsSchema,
  stepServiceSchema,
} from "./request";

const uuid = "7c9e6679-7425-40de-944b-e07fc1f90ae7";
const addr = (kind: "PICKUP" | "DROPOFF" | "STOP", extra: object = {}) => ({
  kind,
  address: "Bulevar kralja Aleksandra 100, Beograd",
  lat: 44.8,
  lng: 20.48,
  floor: 3,
  hasElevator: false,
  handover: "DOOR" as const,
  stairsType: "NARROW" as const,
  vanAccess: "YES" as const,
  parkingDistanceM: "",
  ...extra,
});

const valid = {
  serviceTypeId: uuid,
  cityId: uuid,
  date: "2026-12-20",
  timeFrom: "09:00",
  flexible: false,
  addresses: [addr("PICKUP"), addr("DROPOFF", { floor: 0, stairsType: null })],
  description: "",
  items: [{ key: "frizider", qty: 1, attributes: ["upright"], note: "" }],
  valuablesNote: "",
  photos: [],
  workers: 2,
  needsAssembly: true,
  needsPacking: false,
  customerName: "Jelena",
  customerPhone: "065 123 4567",
  customerEmail: "jelena@example.com",
  note: "",
  consent: true,
  targetCompanySlug: null,
  selectedCompanySlugs: [],
  returnTripId: null,
  draftId: "abcdefghijklmnop1234",
  turnstileToken: "x",
};

describe("requestSchema", () => {
  it("prihvata ispravan upit", () => {
    const r = requestSchema.safeParse(valid);
    expect(r.success).toBe(true);
    expect(r.data?.addresses[0].parkingDistanceM).toBeNull();
  });

  it("traži vreme ili „fleksibilno“", () => {
    expect(stepServiceSchema.safeParse({ ...valid, timeFrom: "" }).success).toBe(false);
    expect(stepServiceSchema.safeParse({ ...valid, timeFrom: "", flexible: true }).success).toBe(
      true,
    );
    expect(requestSchema.safeParse({ ...valid, timeFrom: "" }).success).toBe(false);
  });

  it("bez saglasnosti nema slanja", () => {
    expect(requestSchema.safeParse({ ...valid, consent: false }).success).toBe(false);
  });
});

describe("adrese", () => {
  it("bez lifta, do stana i iznad prizemlja traži tip stepeništa", () => {
    const r = stepAddressesSchema.safeParse({
      addresses: [addr("PICKUP", { stairsType: null }), addr("DROPOFF")],
    });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0].path).toEqual(["addresses", 0, "stairsType"]);
  });

  it("ispred zgrade ne traži stepenište", () => {
    expect(
      stepAddressesSchema.safeParse({
        addresses: [addr("PICKUP", { handover: "CURB", stairsType: null }), addr("DROPOFF")],
      }).success,
    ).toBe(true);
  });

  it("prva je preuzimanje, poslednja dostava, najviše 2 usputne", () => {
    expect(
      stepAddressesSchema.safeParse({ addresses: [addr("DROPOFF"), addr("PICKUP")] }).success,
    ).toBe(false);
    expect(
      stepAddressesSchema.safeParse({
        addresses: [addr("PICKUP"), addr("STOP"), addr("STOP"), addr("DROPOFF")],
      }).success,
    ).toBe(true);
    expect(
      stepAddressesSchema.safeParse({
        addresses: [addr("PICKUP"), addr("STOP"), addr("STOP"), addr("STOP"), addr("DROPOFF")],
      }).success,
    ).toBe(false);
  });
});

describe("stvari", () => {
  const base = { description: "", valuablesNote: "", photos: [] };

  it("„Ostalo“ traži napomenu", () => {
    const item = { key: "ostalo", qty: 20, attributes: ["other", "temperature"] };
    expect(stepItemsSchema.safeParse({ ...base, items: [{ ...item, note: "" }] }).success).toBe(
      false,
    );
    expect(
      stepItemsSchema.safeParse({
        ...base,
        items: [{ ...item, note: "Baloni sa helijumom, ne gnječiti" }],
      }).success,
    ).toBe(true);
  });

  it("dragoceno i zapaljivo traže kratak opis", () => {
    expect(
      stepItemsSchema.safeParse({
        ...base,
        items: [{ key: "kutije", qty: 1, attributes: ["flammable"], note: "" }],
      }).success,
    ).toBe(false);
  });

  it("bez stvari mora opis", () => {
    expect(stepItemsSchema.safeParse({ ...base, items: [] }).success).toBe(false);
    expect(
      stepItemsSchema.safeParse({ ...base, items: [], description: "Selidba garsonjere" }).success,
    ).toBe(true);
  });
});

describe("isDraftPhotoKey", () => {
  it("samo slike ovog nacrta", () => {
    expect(isDraftPhotoKey("private/requests/drafts/abc123/x.webp", "abc123")).toBe(true);
    expect(isDraftPhotoKey("private/requests/drafts/drugi/x.webp", "abc123")).toBe(false);
    expect(isDraftPhotoKey("public/companies/c1/logo/x.webp", "abc123")).toBe(false);
  });
});
