import { describe, expect, it } from "vitest";

import {
  calculatePrice,
  estimateHours,
  floorsWithoutLift,
  isWeekendOrNight,
  kmOutsideCity,
  type PriceList,
  priceRange,
  SAMPLE_JOB,
} from "./pricing";

const pl: PriceList = {
  baseCity: 3500,
  perKm: 75,
  workerPerHour: 1100,
  minPrice: 4000,
  perFloorNoLift: 300,
  assemblyFee: 2000,
  weekendPct: 20,
};

describe("floorsWithoutLift", () => {
  it("broji samo adrese bez lifta gde se nosi do stana", () => {
    expect(
      floorsWithoutLift([
        { floor: 3, hasElevator: false, handover: "DOOR" },
        { floor: 5, hasElevator: true, handover: "DOOR" },
        { floor: 4, hasElevator: false, handover: "CURB" },
      ]),
    ).toBe(3);
  });

  it("usko ×1,25 i spiralno ×1,5 stepenište", () => {
    expect(
      floorsWithoutLift([{ floor: 4, hasElevator: false, handover: "DOOR", stairsType: "NARROW" }]),
    ).toBe(5);
    expect(
      floorsWithoutLift([{ floor: 2, hasElevator: false, handover: "DOOR", stairsType: "SPIRAL" }]),
    ).toBe(3);
    expect(
      floorsWithoutLift(
        [{ floor: 2, hasElevator: false, handover: "DOOR", stairsType: "SPIRAL" }],
        {
          narrow: 1,
          spiral: 2,
        },
      ),
    ).toBe(4);
  });

  it("prizemlje i negativni spratovi ne dodaju ništa", () => {
    expect(floorsWithoutLift([{ floor: 0, hasElevator: false, handover: "DOOR" }])).toBe(0);
    expect(floorsWithoutLift([{ floor: -1, hasElevator: false, handover: "DOOR" }])).toBe(0);
  });
});

describe("estimateHours", () => {
  it.each([
    [0, 0, 1],
    [8.4, 3, 2], // 1 + 0,42 + 0,75 = 2,17 → 2
    [20, 0, 2], // 1 + 1 = 2
    [10, 4, 2.5], // 1 + 0,5 + 1 = 2,5
    [100, 0, 6], // 1 + 5
  ])("km=%d, spratovi=%d → %d h", (km, floors, hours) =>
    expect(estimateHours(km, floors)).toBe(hours),
  );
});

describe("kmOutsideCity", () => {
  it("ukupno − 2 × radius, najmanje 0", () => {
    expect(kmOutsideCity(8, 15)).toBe(0);
    expect(kmOutsideCity(95, 15)).toBe(65);
  });
});

describe("calculatePrice", () => {
  it("primer obračuna: 8 km, 2 radnika, 3. sprat bez lifta, demontaža", () => {
    // sati = 1 + 0,4 + 0,75 = 2,15 → 2; 3500 + 2×2×1100 + 3×300 + 2000 = 10.800
    expect(calculatePrice(pl, SAMPLE_JOB)).toBe(10800);
  });

  it("poštuje minimalnu cenu", () => {
    expect(
      calculatePrice(pl, {
        totalKm: 2,
        kmOutsideCity: 0,
        workers: 0,
        addresses: [],
        assembly: false,
        weekendOrNight: false,
      }),
    ).toBe(4000);
  });

  it("km van grada se naplaćuju", () => {
    const p = calculatePrice(pl, {
      ...SAMPLE_JOB,
      totalKm: 95,
      kmOutsideCity: 65,
      addresses: [],
      assembly: false,
    });
    // sati = 1 + 4,75 = 5,75 → 6 (zaokruženo na 0,5: 5,5 ili 6? 5,75×2=11,5 → 12/2 = 6)
    expect(p).toBe(3500 + 65 * 75 + 2 * 6 * 1100);
  });

  it("vikend/noć dodaje procenat na celu cenu (i na minimalnu)", () => {
    expect(calculatePrice(pl, { ...SAMPLE_JOB, weekendOrNight: true })).toBe(12960);
    expect(
      calculatePrice(pl, {
        totalKm: 1,
        kmOutsideCity: 0,
        workers: 0,
        addresses: [],
        assembly: false,
        weekendOrNight: true,
      }),
    ).toBe(4800);
  });

  it("trotoar umesto stana smanjuje cenu", () => {
    const curb = calculatePrice(pl, {
      ...SAMPLE_JOB,
      addresses: SAMPLE_JOB.addresses.map((a) => ({ ...a, handover: "CURB" as const })),
    });
    expect(curb).toBeLessThan(calculatePrice(pl, SAMPLE_JOB));
  });
});

describe("priceRange", () => {
  it("±15% zaokruženo na 100 din", () => {
    expect(priceRange(10800)).toEqual({ min: 9200, max: 12400 });
  });
});

describe("isWeekendOrNight", () => {
  it.each([
    ["2026-12-12", null, true], // subota
    ["2026-12-13", "10:00", true], // nedelja
    ["2026-12-09", "09:00", false], // sreda
    ["2026-12-09", "06:30", true],
    ["2026-12-09", "21:30", true],
    ["2026-12-09", "21:00", false],
  ])("%s %s → %s", (d, t, r) => expect(isWeekendOrNight(d, t)).toBe(r));
});
