import { describe, expect, it } from "vitest";

import { canCarry, requiredCapabilities, suggestCapabilities } from "./cargo";

describe("requiredCapabilities", () => {
  it("lomljivo i dragoceno ne traže posebnu sposobnost", () => {
    expect(requiredCapabilities(["fragile", "valuable", "other"])).toEqual([]);
  });

  it("vlaga i toplota traže zatvoren kombi (jednom)", () => {
    expect(requiredCapabilities(["moisture", "temperature"])).toEqual(["covered"]);
  });

  it("kvarljivo traži hladnjaču, zapaljivo dozvolu, teško opremu", () => {
    expect(requiredCapabilities(["perishable", "flammable", "heavy"]).sort()).toEqual(
      ["flammable", "heavy", "refrigerated"].sort(),
    );
  });
});

describe("canCarry", () => {
  it("firma bez hladnjače ne može kvarljivo", () => {
    expect(canCarry(["covered"], ["perishable"])).toBe(false);
    expect(canCarry(["covered", "refrigerated"], ["perishable", "fragile"])).toBe(true);
  });
});

describe("suggestCapabilities", () => {
  it("predlaže iz aktivnih vozila", () => {
    expect(
      suggestCapabilities([
        { bodyType: "OPEN", isRefrigerated: true },
        { bodyType: "VAN", isRefrigerated: false, isActive: false },
      ]).sort(),
    ).toEqual(["covered", "refrigerated"]);
    expect(suggestCapabilities([{ bodyType: "VAN", isRefrigerated: false }])).toEqual(["covered"]);
    expect(suggestCapabilities([{ bodyType: "OPEN", isRefrigerated: false }])).toEqual([]);
  });
});
