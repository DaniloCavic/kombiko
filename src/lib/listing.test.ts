import { describe, expect, it } from "vitest";

import { applyFilters, type ListingCard, parseFilters, sortCards } from "./listing";

const card = (p: Partial<ListingCard>): ListingCard => ({
  id: p.name ?? "x",
  slug: p.name ?? "x",
  name: "x",
  logoUrl: null,
  cityName: "Beograd",
  ratingAvg: 0,
  ratingCount: 0,
  jobsDone: 0,
  issues: 0,
  isVerified: false,
  featured: false,
  worksWeekends: false,
  minPrice: null,
  hasWorkers: true,
  maxPayload: 1000,
  ...p,
});

const a = card({
  name: "A",
  ratingAvg: 4.9,
  ratingCount: 30,
  minPrice: 5000,
  maxPayload: 1400,
  worksWeekends: true,
});
const b = card({
  name: "B",
  ratingAvg: 4.2,
  ratingCount: 5,
  minPrice: 3500,
  featured: true,
  hasWorkers: false,
});
const c = card({ name: "C", minPrice: null, maxPayload: 2000 });

describe("parseFilters", () => {
  it("čita poznate vrednosti, ostalo ignoriše", () => {
    expect(parseFilters({ radnici: "1", nosivost: "1500", ocena: "4", sort: "cena" })).toEqual({
      radnici: true,
      vikend: false,
      nosivost: 1500,
      ocena: 4,
      sort: "cena",
    });
    expect(parseFilters({ nosivost: "777", ocena: "x", sort: "haker" })).toMatchObject({
      nosivost: null,
      ocena: null,
      sort: "preporuceno",
    });
  });
});

describe("applyFilters", () => {
  const all = [a, b, c];
  const none = parseFilters({});
  it("radnici, vikend, nosivost, ocena", () => {
    expect(applyFilters(all, { ...none, radnici: true }).map((x) => x.name)).toEqual(["A", "C"]);
    expect(applyFilters(all, { ...none, vikend: true }).map((x) => x.name)).toEqual(["A"]);
    expect(applyFilters(all, { ...none, nosivost: 1500 }).map((x) => x.name)).toEqual(["C"]);
    expect(applyFilters(all, { ...none, ocena: 4.5 }).map((x) => x.name)).toEqual(["A"]);
  });
});

describe("sortCards", () => {
  it("preporučeno: istaknute prve, pa ocena", () => {
    expect(sortCards([c, a, b], "preporuceno").map((x) => x.name)).toEqual(["B", "A", "C"]);
  });
  it("ocena", () => {
    expect(sortCards([c, b, a], "ocena").map((x) => x.name)).toEqual(["A", "B", "C"]);
  });
  it("cena: najjeftinija prva, bez cenovnika na kraju", () => {
    expect(sortCards([c, a, b], "cena").map((x) => x.name)).toEqual(["B", "A", "C"]);
  });
});
