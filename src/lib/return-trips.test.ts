import { describe, expect, it } from "vitest";

import { formatRsd } from "./format";
import {
  canReopen,
  dateFits,
  isTripExpired,
  matchesTrip,
  tripPrice,
  tripPriceLabel,
  tripWindowLabel,
} from "./return-trips";

const NS = { lat: 45.2671, lng: 19.8335 };
const BG = { lat: 44.8125, lng: 20.4612 };
const ZEMUN = { lat: 44.8433, lng: 20.4011 }; // ~6 km od centra BG
const FUTOG = { lat: 45.2386, lng: 19.7046 }; // ~10 km od centra NS
const SOMBOR = { lat: 45.7742, lng: 19.1122 };

const trip = {
  from: NS,
  to: BG,
  departFrom: "2026-12-12",
  departTo: "2026-12-12",
  maxDetourKm: 20,
};

describe("matchesTrip", () => {
  it("odgovara kad su preuzimanje i dostava blizu, a datum u prozoru", () => {
    expect(
      matchesTrip(trip, { pickup: FUTOG, dropoff: ZEMUN, date: "2026-12-12", flexible: false }),
    ).toBe(true);
  });
  it("ne odgovara obrnutom smeru", () => {
    expect(
      matchesTrip(trip, { pickup: ZEMUN, dropoff: FUTOG, date: "2026-12-12", flexible: false }),
    ).toBe(false);
  });
  it("ne odgovara kad je preuzimanje predaleko", () => {
    expect(
      matchesTrip(trip, { pickup: SOMBOR, dropoff: BG, date: "2026-12-12", flexible: false }),
    ).toBe(false);
  });
  it("odstupanje 5 km isključuje Futog (oko 10 km)", () => {
    expect(
      matchesTrip(
        { ...trip, maxDetourKm: 5 },
        { pickup: FUTOG, dropoff: BG, date: "2026-12-12", flexible: false },
      ),
    ).toBe(false);
  });
  it("drugi datum ne odgovara, osim kad je upit fleksibilan (±2 dana)", () => {
    const req = { pickup: NS, dropoff: BG, date: "2026-12-14", flexible: false };
    expect(matchesTrip(trip, req)).toBe(false);
    expect(matchesTrip(trip, { ...req, flexible: true })).toBe(true);
    expect(matchesTrip(trip, { ...req, date: "2026-12-15", flexible: true })).toBe(false);
  });
});

describe("dateFits", () => {
  it("prozor od–do", () => {
    const t = { departFrom: "2026-12-10", departTo: "2026-12-13" };
    expect(dateFits(t, "2026-12-09", false)).toBe(false);
    expect(dateFits(t, "2026-12-10", false)).toBe(true);
    expect(dateFits(t, "2026-12-13", false)).toBe(true);
    expect(dateFits(t, "2026-12-08", true)).toBe(true);
  });
});

describe("tripPrice", () => {
  it("fiksna cena zamenjuje izračunatu", () => {
    expect(tripPrice({ priceType: "FIXED", fixedPrice: 8000, discountPct: null }, 15000)).toBe(
      8000,
    );
  });
  it("popust u % na izračunatu cenu, zaokruženo na 100 din", () => {
    expect(tripPrice({ priceType: "DISCOUNT", fixedPrice: null, discountPct: 30 }, 14250)).toBe(
      10000,
    );
  });
  it("tekst cene", () => {
    expect(
      tripPriceLabel({ priceType: "FIXED", fixedPrice: 8000, discountPct: null }, formatRsd),
    ).toBe("8.000 din");
    expect(
      tripPriceLabel({ priceType: "DISCOUNT", fixedPrice: null, discountPct: 25 }, formatRsd),
    ).toBe("25% jeftinije od cenovnika");
  });
});

describe("statusi", () => {
  it("istek posle poslednjeg dana polaska", () => {
    expect(isTripExpired({ status: "OPEN", departTo: "2026-12-12" }, "2026-12-12")).toBe(false);
    expect(isTripExpired({ status: "OPEN", departTo: "2026-12-12" }, "2026-12-13")).toBe(true);
    expect(isTripExpired({ status: "BOOKED", departTo: "2026-12-12" }, "2026-12-13")).toBe(false);
  });
  it("ponovno otvaranje", () => {
    expect(canReopen({ status: "BOOKED", departTo: "2026-12-12" }, "2026-12-10")).toBe(true);
    expect(canReopen({ status: "CANCELLED", departTo: "2026-12-12" }, "2026-12-13")).toBe(false);
    expect(canReopen({ status: "OPEN", departTo: "2026-12-12" }, "2026-12-10")).toBe(false);
  });
  it("prozor polaska", () => {
    expect(tripWindowLabel("2026-12-12", "2026-12-12")).toBe("12.12.2026.");
    expect(tripWindowLabel("2026-12-12", "2026-12-14")).toBe("12.12. – 14.12.2026.");
  });
});
