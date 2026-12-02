import { describe, expect, it } from "vitest";

import { detectImageType, isCompanyPublicKey, publicFileUrl } from "./files";

describe("detectImageType", () => {
  it("prepoznaje jpg, png i webp po potpisu", () => {
    expect(detectImageType(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe("image/jpeg");
    expect(detectImageType(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe(
      "image/png",
    );
    const webp = new TextEncoder().encode("RIFF\0\0\0\0WEBPVP8 ");
    expect(detectImageType(webp)).toBe("image/webp");
  });

  it("odbija sve ostalo (npr. PDF ili tekst preimenovan u .jpg)", () => {
    expect(detectImageType(new TextEncoder().encode("%PDF-1.7"))).toBeNull();
    expect(detectImageType(new TextEncoder().encode("<svg"))).toBeNull();
    expect(detectImageType(new Uint8Array([]))).toBeNull();
  });
});

describe("isCompanyPublicKey", () => {
  it("samo ključevi te firme", () => {
    expect(isCompanyPublicKey("public/companies/c1/logo/a.webp", "c1")).toBe(true);
    expect(isCompanyPublicKey("public/companies/c2/logo/a.webp", "c1")).toBe(false);
    expect(isCompanyPublicKey("public/companies/c1/../c2/a.webp", "c1")).toBe(false);
  });
});

describe("publicFileUrl", () => {
  it("vodi kroz /api/files", () => {
    expect(publicFileUrl("public/companies/c1/logo/a.webp")).toBe(
      "/api/files/public/companies/c1/logo/a.webp",
    );
    expect(publicFileUrl(null)).toBeNull();
  });
});
