import { describe, expect, it } from "vitest";

import { coversAny, coversPoint, radiusLabel } from "./coverage";

const ns = { lat: 45.2671, lng: 19.8335 };
const subotica = { lat: 46.1003, lng: 19.6658 };
const vranje = { lat: 42.5514, lng: 21.9003 };
const bg = { lat: 44.8125, lng: 20.4612 };

describe("coversPoint", () => {
  it("firma iz Novog Sada sa krugom 100 km pokriva Suboticu i Beograd, ne Vranje", () => {
    const c = { base: ns, radiusKm: 100 };
    expect(coversPoint(c, subotica)).toBe(true);
    expect(coversPoint(c, bg)).toBe(true);
    expect(coversPoint(c, vranje)).toBe(false);
  });

  it("cela Srbija pokriva sve", () => {
    expect(coversPoint({ base: ns, radiusKm: null }, vranje)).toBe(true);
  });
});

describe("coversAny", () => {
  it("selidba Novi Sad → Vranje stiže firmi iz Novog Sada (preuzimanje je u krugu)", () => {
    expect(coversAny({ base: ns, radiusKm: 30 }, [ns, vranje])).toBe(true);
    expect(coversAny({ base: ns, radiusKm: 30 }, [bg, vranje])).toBe(false);
  });
});

describe("radiusLabel", () => {
  it("čitljiv opis", () => {
    expect(radiusLabel(100, "Novi Sad")).toBe("Do 100 km od grada Novi Sad");
    expect(radiusLabel(null, "Novi Sad")).toBe("Cela Srbija");
  });
});
