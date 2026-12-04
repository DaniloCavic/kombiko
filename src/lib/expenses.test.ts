import { describe, expect, it } from "vitest";

import {
  monthLabel,
  monthRange,
  parseMonth,
  profit,
  shiftMonth,
  totalsByCategory,
} from "./expenses";

describe("expenses", () => {
  it("monthRange", () => {
    expect(monthRange("2026-12")).toEqual({ from: "2026-12-01", to: "2026-12-31" });
    expect(monthRange("2028-02")).toEqual({ from: "2028-02-01", to: "2028-02-29" });
    expect(monthRange("2027-02")).toEqual({ from: "2027-02-01", to: "2027-02-28" });
  });
  it("parseMonth", () => {
    expect(parseMonth("2026-12")).toBe("2026-12");
    expect(parseMonth("2026-13")).toBeNull();
    expect(parseMonth("x")).toBeNull();
    expect(parseMonth(undefined)).toBeNull();
  });
  it("shiftMonth", () => {
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
    expect(shiftMonth("2027-01", -1)).toBe("2026-12");
    expect(shiftMonth("2026-05", -12)).toBe("2025-05");
  });
  it("monthLabel", () => {
    expect(monthLabel("2026-12")).toBe("decembar 2026.");
  });
  it("totalsByCategory", () => {
    expect(
      totalsByCategory([
        { category: "FUEL", amount: 1000 },
        { category: "SALARY", amount: 50000 },
        { category: "FUEL", amount: 2500 },
      ]),
    ).toEqual([
      { category: "SALARY", label: "Plate", amount: 50000 },
      { category: "FUEL", label: "Gorivo", amount: 3500 },
    ]);
  });
  it("profit", () => {
    expect(profit(100000, 120000)).toBe(-20000);
  });
});
