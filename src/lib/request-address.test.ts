import { describe, expect, it } from "vitest";

import { addressDetailParts } from "./request-address";

const base = {
  floor: 0,
  hasElevator: false,
  stairsType: "STANDARD" as const,
  handover: "DOOR" as const,
  vanAccess: "YES" as const,
};

describe("addressDetailParts", () => {
  it("prizemlje: bez lifta i stepeništa", () => {
    expect(addressDetailParts(base)).toEqual([
      "prizemlje",
      "u stanu / kući",
      "ima prilaz kombijem",
    ]);
  });
  it("sprat bez lifta u stan: vrsta stepeništa", () => {
    expect(addressDetailParts({ ...base, floor: 3, stairsType: "NARROW" })[0]).toBe(
      "3. sprat, bez lifta (usko stepenište)",
    );
  });
  it("sprat sa liftom ili ispred zgrade: bez stepeništa", () => {
    expect(addressDetailParts({ ...base, floor: 5, hasElevator: true })[0]).toBe("5. sprat, lift");
    expect(addressDetailParts({ ...base, floor: 2, handover: "CURB" })[0]).toBe(
      "2. sprat, bez lifta",
    );
  });
  it("parking", () => {
    expect(addressDetailParts({ ...base, parkingDistanceM: 10 }).at(-1)).toBe("parking 10 m");
  });
});
