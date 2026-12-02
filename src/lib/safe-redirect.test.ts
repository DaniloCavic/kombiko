import { describe, expect, it } from "vitest";

import { safeRedirectPath } from "./safe-redirect";

describe("safeRedirectPath", () => {
  it("propušta interne putanje", () => {
    expect(safeRedirectPath("/panel/upiti?x=1", "/panel")).toBe("/panel/upiti?x=1");
  });

  it.each([null, undefined, "", "https://zlo.com", "//zlo.com", "/\\zlo.com", "panel"])(
    "vraća podrazumevanu putanju za %j",
    (value) => {
      expect(safeRedirectPath(value, "/panel")).toBe("/panel");
    },
  );
});
