import { describe, expect, it } from "vitest";

import { formatPlate, plateKey } from "./plates";

describe("plateKey", () => {
  it("isti ključ bez obzira na razmake, crtice i mala slova", () => {
    expect(plateKey("BG 123-AB")).toBe("BG123AB");
    expect(plateKey("bg123ab")).toBe("BG123AB");
    expect(plateKey("BG-123-AB")).toBe("BG123AB");
    expect(plateKey(" ns 4567 čž ")).toBe("NS4567ČŽ");
  });
  it("odbija tablice bez slova ili brojeva i predugačke", () => {
    expect(plateKey("123456")).toBeNull();
    expect(plateKey("ABCDEF")).toBeNull();
    expect(plateKey("BG")).toBeNull();
    expect(plateKey("BG12345678901")).toBeNull();
    expect(plateKey("BG#123")).toBeNull();
  });
});

describe("formatPlate", () => {
  it("velika slova i jedan razmak", () => {
    expect(formatPlate("  bg   123-ab ")).toBe("BG 123-AB");
  });
});
