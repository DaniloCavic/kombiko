import { describe, expect, it } from "vitest";

import { isNavItemActive, panelNav } from "./nav-config";

describe("isNavItemActive", () => {
  it("početna je aktivna samo na tačnoj putanji", () => {
    expect(isNavItemActive("/panel", "/panel", "/panel")).toBe(true);
    expect(isNavItemActive("/panel", "/panel/upiti", "/panel")).toBe(false);
  });

  it("ostale stavke su aktivne i na podstranicama", () => {
    expect(isNavItemActive("/panel/upiti", "/panel/upiti/123", "/panel")).toBe(true);
    expect(isNavItemActive("/panel/upiti", "/panel/upitix", "/panel")).toBe(false);
  });

  it("donji meni na telefonu ima najviše 4 stavke", () => {
    expect(panelNav.filter((item) => item.mobile).length).toBeLessThanOrEqual(4);
  });
});
