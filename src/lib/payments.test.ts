import { describe, expect, it } from "vitest";

import { ipsQrPayload, model97Control, normalizeAccount, referenceFromNumber } from "./payments";

describe("model97Control", () => {
  it("kontrolni broj zadovoljava MOD 97 = 1", () => {
    for (const base of ["20260001", "123456", "2027000123"]) {
      const ref = `${base}${model97Control(base)}`;
      expect(BigInt(ref) % BigInt(97)).toBe(BigInt(1));
    }
  });
  it("poziv na broj iz broja predračuna", () => {
    const ref = referenceFromNumber("PR-2026-0001");
    expect(ref.endsWith("20260001")).toBe(true);
    expect(ref).toHaveLength(10);
  });
});

describe("normalizeAccount", () => {
  it("dopunjava srednji deo nulama", () => {
    expect(normalizeAccount("160-123-45")).toBe("160000000000012345");
    expect(normalizeAccount("160000000000012345")).toBe("160000000000012345");
    expect(normalizeAccount("16-123-45")).toBeNull();
    expect(normalizeAccount("abc")).toBeNull();
  });
});

describe("ipsQrPayload", () => {
  it("polja po NBS redosledu", () => {
    expect(
      ipsQrPayload({
        account: "160-123-45",
        recipient: "Kombiko | Novi Sad",
        amountRsd: 3200,
        purpose: "Kombiko Pro – 2 vozila × 1 mesec",
        reference: "4120260001",
      }),
    ).toBe(
      "K:PR|V:01|C:1|R:160000000000012345|N:Kombiko Novi Sad|I:RSD3200,00|SF:221|S:Kombiko Pro – 2 vozila × 1 mesec|RO:974120260001",
    );
  });
  it("neispravan račun → null", () => {
    expect(
      ipsQrPayload({ account: "", recipient: "x", amountRsd: 1, purpose: "x", reference: "1" }),
    ).toBeNull();
  });
});
