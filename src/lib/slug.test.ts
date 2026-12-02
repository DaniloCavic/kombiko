import { describe, expect, it } from "vitest";

import { slugify, uniqueSlug } from "./slug";

describe("slugify", () => {
  it.each([
    ["Brza Selidba BG", "brza-selidba-bg"],
    ["Selidbe Čačak & Kraljevo", "selidbe-cacak-kraljevo"],
    ["Đorđević prevoz d.o.o.", "djordjevic-prevoz-d-o-o"],
    ["  ŠŽĆ  ", "szc"],
    ["!!!", "firma"],
  ])("%s → %s", (input, expected) => expect(slugify(input)).toBe(expected));

  it("skraćuje dugačke nazive bez crtice na kraju", () => {
    const s = slugify("a".repeat(59) + " bbb");
    expect(s.length).toBeLessThanOrEqual(60);
    expect(s.endsWith("-")).toBe(false);
  });
});

describe("uniqueSlug", () => {
  it("dodaje broj kad je slug zauzet", async () => {
    const taken = new Set(["kombi", "kombi-2"]);
    await expect(uniqueSlug("Kombi", async (s) => taken.has(s))).resolves.toBe("kombi-3");
    await expect(uniqueSlug("Novi", async (s) => taken.has(s))).resolves.toBe("novi");
  });
});
