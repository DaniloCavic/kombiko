import { describe, expect, it } from "vitest";

import { normalizePhone, phoneSchema } from "./phone";

describe("normalizePhone", () => {
  it.each([
    ["064 123 4567", "+381641234567"],
    ["064/123-45-67", "+381641234567"],
    ["0641234567", "+381641234567"],
    ["+381 64 123 4567", "+381641234567"],
    ["00381641234567", "+381641234567"],
    ["381641234567", "+381641234567"],
    ["011 123 4567", "+381111234567"],
    ["021/123-456", "+38121123456"],
    ["(065) 12 34 567", "+381651234567"],
    ["+49 151 23456789", "+4915123456789"],
  ])("%s → %s", (input, expected) => {
    expect(normalizePhone(input)).toBe(expected);
  });

  it.each(["", "   ", "abc", "123", "064", "+381 0641234567", "641234567", "+381 64 12"])(
    "odbija neispravan broj %j",
    (input) => {
      expect(normalizePhone(input)).toBeNull();
    },
  );
});

describe("phoneSchema", () => {
  it("prihvata ispravan broj", () => {
    expect(phoneSchema.safeParse("064 123 4567").success).toBe(true);
  });

  it("daje poruku na srpskom za neispravan broj", () => {
    const result = phoneSchema.safeParse("12");
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toContain("Broj telefona nije ispravan");
  });
});
