import { describe, expect, it } from "vitest";

import {
  allWithinRadius,
  estimateRouteKm,
  formatPhotonFeatures,
  haversineKm,
  typedHouseNumber,
} from "./geo";

const bg = { lat: 44.8125, lng: 20.4612 };
const ns = { lat: 45.2671, lng: 19.8335 };

describe("haversineKm", () => {
  it("Beograd – Novi Sad vazdušnom linijom je oko 70 km", () => {
    const d = haversineKm(bg, ns);
    expect(d).toBeGreaterThan(68);
    expect(d).toBeLessThan(72);
  });

  it("ista tačka je 0", () => {
    expect(haversineKm(bg, bg)).toBe(0);
  });
});

describe("estimateRouteKm", () => {
  it("zbir deonica × 1,3, na jednu decimalu", () => {
    const d = estimateRouteKm([bg, ns]);
    expect(d).toBeCloseTo(haversineKm(bg, ns) * 1.3, 0);
    expect(estimateRouteKm([bg])).toBe(0);
  });
});

describe("allWithinRadius", () => {
  it("Novi Beograd je u krugu od 15 km, Novi Sad nije", () => {
    expect(allWithinRadius([{ lat: 44.8062, lng: 20.4013 }], bg, 15)).toBe(true);
    expect(allWithinRadius([{ lat: 44.8062, lng: 20.4013 }, ns], bg, 15)).toBe(false);
  });
});

describe("formatPhotonFeatures", () => {
  it("pravi čitljivu adresu i izbacuje duplikate", () => {
    const f = (props: object, c: [number, number] = [20.48, 44.8]) => ({
      geometry: { coordinates: c },
      properties: props,
    });
    expect(
      formatPhotonFeatures([
        f({ street: "Bulevar kralja Aleksandra", housenumber: "100", city: "Beograd" }),
        f({ street: "Bulevar kralja Aleksandra", housenumber: "100", city: "Beograd" }),
        f({ name: "Ušće", street: "Bulevar Mihajla Pupina", housenumber: "4", city: "Beograd" }),
        f({}),
      ]),
    ).toEqual([
      { label: "Bulevar kralja Aleksandra 100, Beograd", lat: 44.8, lng: 20.48 },
      { label: "Ušće, Bulevar Mihajla Pupina 4, Beograd", lat: 44.8, lng: 20.48 },
    ]);
  });
});

describe("formatPhotonFeatures – pravi podaci iz Srbije", () => {
  const f = (props: object, c: [number, number]) => ({
    geometry: { coordinates: c },
    properties: props,
  });
  const ns = { lat: 45.2671, lng: 19.8335 };

  it("latinica, samo Srbija, najbliže prvo, ukucan kućni broj se zadržava", () => {
    const out = formatPhotonFeatures(
      [
        f(
          {
            countrycode: "BA",
            street: "Jurija Gagarina",
            housenumber: "50",
            city: "Bijeljina",
            type: "house",
          },
          [19.21, 44.76],
        ),
        f({ countrycode: "RS", name: "Футошка", city: "Нови Сад", type: "street" }, [19.81, 45.25]),
        f({ countrycode: "RS", name: "Футошка", city: "Сомбор", type: "street" }, [19.11, 45.77]),
      ],
      { typedNumber: "10", near: ns },
    );
    expect(out.map((o) => o.label)).toEqual(["Futoška 10, Novi Sad", "Futoška 10, Sombor"]);
  });
});

describe("typedHouseNumber", () => {
  it.each([
    ["Futoška 10", "10"],
    ["Krunska 12a, Beograd", "12a"],
    ["Bulevar oslobođenja", null],
    ["Ulica 1. maja", null],
  ])("%s → %s", (q, n) => expect(typedHouseNumber(q)).toBe(n));
});
