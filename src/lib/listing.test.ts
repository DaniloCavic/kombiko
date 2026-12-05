import { describe, expect, it } from "vitest";

import {
  activeFilterCount,
  applyFilters,
  type ListingCard,
  type ListingVehicle,
  parseFilters,
  sortCards,
  withDistance,
} from "./listing";

const van = (p: Partial<ListingVehicle> = {}): ListingVehicle => ({
  body: "VAN",
  hasLift: false,
  isRefrigerated: false,
  payloadKg: 1000,
  volumeM3: 10,
  lengthCm: 300,
  ...p,
});

const card = (p: Partial<ListingCard>): ListingCard => ({
  id: p.name ?? "x",
  slug: p.name ?? "x",
  name: "x",
  logoUrl: null,
  photoUrl: null,
  cityName: "Beograd",
  base: { lat: 44.8, lng: 20.46 },
  radiusKm: 150,
  distanceKm: null,
  ratingAvg: 0,
  ratingCount: 0,
  jobsDone: 0,
  issues: 0,
  isVerified: false,
  featured: false,
  minPrice: null,
  hasWorkers: true,
  maxPayload: 1000,
  capabilities: [],
  vehicles: [van()],
  ...p,
});

const a = card({
  name: "A",
  ratingAvg: 4.9,
  ratingCount: 30,
  minPrice: 5000,
  isVerified: true,
  capabilities: ["heavy", "covered"],
  vehicles: [van({ body: "TARP", hasLift: true, payloadKg: 1500, lengthCm: 420 })],
});
const b = card({
  name: "B",
  ratingAvg: 4.2,
  ratingCount: 5,
  minPrice: 3500,
  featured: true,
  hasWorkers: false,
  base: { lat: 45.25, lng: 19.84 }, // Novi Sad
});
const c = card({
  name: "C",
  minPrice: null,
  vehicles: [van({ payloadKg: 2000 }), van({ body: "TARP", payloadKg: 900 })],
});

describe("parseFilters", () => {
  it("čita ispravne vrednosti i ignoriše pogrešne", () => {
    const f = parseFilters({
      karoserija: "TARP",
      rampa: "1",
      nosivost: "1500",
      teret: ["heavy", "nepostoji"],
      udaljenost: "50",
      sort: "ocena",
    });
    expect(f).toMatchObject({
      karoserija: "TARP",
      rampa: true,
      nosivost: 1500,
      teret: ["heavy"],
      udaljenost: 50,
      sort: "ocena",
    });
    expect(parseFilters({ karoserija: "X", nosivost: "1234", sort: "x" })).toMatchObject({
      karoserija: null,
      nosivost: null,
      sort: "preporuceno",
    });
    expect(activeFilterCount(f)).toBe(5);
  });
});

describe("applyFilters", () => {
  const none = parseFilters({});
  it("uslovi za kombi važe za isti kombi", () => {
    // C ima ceradu (900 kg) i furgon (2.000 kg), ali nema ceradu od 1.500 kg.
    const f = { ...none, karoserija: "TARP" as const, nosivost: 1500 };
    expect(applyFilters([a, b, c], f).map((x) => x.name)).toEqual(["A"]);
    expect(applyFilters([a, b, c], { ...none, rampa: true }).map((x) => x.name)).toEqual(["A"]);
    expect(applyFilters([a, b, c], { ...none, duzina: 4 }).map((x) => x.name)).toEqual(["A"]);
  });
  it("teret, radnici, registrovana, ocena", () => {
    expect(applyFilters([a, b, c], { ...none, teret: ["heavy"] }).map((x) => x.name)).toEqual([
      "A",
    ]);
    expect(applyFilters([a, b, c], { ...none, radnici: true }).map((x) => x.name)).toEqual([
      "A",
      "C",
    ]);
    expect(applyFilters([a, b, c], { ...none, registrovana: true })).toHaveLength(1);
    expect(applyFilters([a, b, c], { ...none, ocena: 4.5 }).map((x) => x.name)).toEqual(["A"]);
  });
  it("udaljenost od traženog mesta", () => {
    const list = withDistance([a, b], { lat: 44.81, lng: 20.46 }); // Beograd
    expect(list.map((x) => x.distanceKm! < 5)).toEqual([true, false]);
    expect(applyFilters(list, { ...none, udaljenost: 50 }).map((x) => x.name)).toEqual(["A"]);
  });
});

describe("sortCards", () => {
  it("bez mesta: istaknute pa ocena; po oceni", () => {
    expect(sortCards([a, b, c], "preporuceno").map((x) => x.name)).toEqual(["B", "A", "C"]);
    expect(sortCards([a, b, c], "ocena").map((x) => x.name)).toEqual(["A", "B", "C"]);
  });

  it("sa mestom: uvek najbliže prvo, i ispred istaknutih", () => {
    const fromNs = withDistance([a, b], { lat: 45.2, lng: 19.8 }); // Novi Sad
    expect(sortCards(fromNs, "preporuceno").map((x) => x.name)).toEqual(["B", "A"]);
    // Istaknuta firma B (Novi Sad) ide iza bliže firme iz Beograda.
    const bg = { ...a, name: "BG", base: { lat: 44.81, lng: 20.46 } };
    const fromBg = withDistance([b, bg], { lat: 44.8, lng: 20.46 });
    expect(sortCards(fromBg, "preporuceno").map((x) => x.name)).toEqual(["BG", "B"]);
  });

  it("stari linkovi za cenu i udaljenost daju podrazumevani redosled", () => {
    expect(parseFilters({ sort: "cena" }).sort).toBe("preporuceno");
    expect(parseFilters({ sort: "udaljenost" }).sort).toBe("preporuceno");
  });
});
