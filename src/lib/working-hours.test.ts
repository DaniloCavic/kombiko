import { describe, expect, it } from "vitest";

import { DEFAULT_WORKING_HOURS, hoursFromJson, hoursToJson, summarizeHours } from "./working-hours";

describe("radno vreme", () => {
  it("čuva i čita isto", () => {
    expect(hoursFromJson(hoursToJson(DEFAULT_WORKING_HOURS))).toEqual(DEFAULT_WORKING_HOURS);
  });

  it("prazna vrednost daje podrazumevano radno vreme", () => {
    expect(hoursFromJson(null)).toEqual(DEFAULT_WORKING_HOURS);
  });

  it("sažetak spaja iste uzastopne dane", () => {
    expect(summarizeHours(hoursToJson(DEFAULT_WORKING_HOURS))).toEqual([
      { label: "Pon–Pet", value: "08:00–20:00" },
      { label: "Sub", value: "09:00–15:00" },
      { label: "Ned", value: "Ne radi" },
    ]);
  });
});
