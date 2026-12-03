import { describe, expect, it } from "vitest";

import {
  formatDate,
  formatDateOnly,
  formatEurCents,
  formatRsd,
  fromDateInputValue,
  toDateInputValue,
} from "./format";

describe("formatRsd", () => {
  it.each([
    [0, "0 din"],
    [950, "950 din"],
    [12500, "12.500 din"],
    [1250000, "1.250.000 din"],
    [12499.6, "12.500 din"],
  ])("%d → %s", (n, s) => expect(formatRsd(n)).toBe(s));
});

describe("formatEurCents", () => {
  it.each([
    [500, "5 €"],
    [1500, "15 €"],
    [1550, "15,50 €"],
    [150000, "1.500 €"],
  ])("%d → %s", (n, s) => expect(formatEurCents(n)).toBe(s));
});

describe("datumi", () => {
  it("prikazuje datum po beogradskom vremenu", () => {
    // 23:30 UTC 8.12. je već 9.12. u Beogradu (zimsko vreme, UTC+1)
    expect(formatDate(new Date("2026-12-08T23:30:00Z"))).toBe("09.12.2026.");
  });

  it("datum bez vremena se ne pomera", () => {
    expect(formatDateOnly(new Date("2026-12-09T00:00:00Z"))).toBe("09.12.2026.");
  });

  it("konvertuje za <input type=date> i nazad", () => {
    const d = fromDateInputValue("2027-03-01");
    expect(toDateInputValue(d)).toBe("2027-03-01");
    expect(toDateInputValue(null)).toBe("");
  });
});

import { plural } from "./format";

describe("plural", () => {
  const f: [string, string, string] = ["firma", "firme", "firmi"];
  it.each([
    [1, "firma"],
    [2, "firme"],
    [4, "firme"],
    [5, "firmi"],
    [11, "firmi"],
    [12, "firmi"],
    [21, "firma"],
    [22, "firme"],
    [0, "firmi"],
  ])("%d → %s", (n, s) => expect(plural(n, f)).toBe(s));
});
