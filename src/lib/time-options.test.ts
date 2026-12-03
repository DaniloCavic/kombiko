import { describe, expect, it } from "vitest";

import { timeOptions } from "./time-options";

describe("timeOptions", () => {
  it("24 časa, korak 30 min", () => {
    const all = timeOptions();
    expect(all).toHaveLength(48);
    expect(all[0]).toBe("00:00");
    expect(all[16]).toBe("08:00");
    expect(all.at(-1)).toBe("23:30");
    expect(all.some((t) => /AM|PM/.test(t))).toBe(false);
  });

  it("raspon", () => {
    expect(timeOptions("06:00", "07:00")).toEqual(["06:00", "06:30", "07:00"]);
  });
});
