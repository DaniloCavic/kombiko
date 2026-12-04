import { describe, expect, it } from "vitest";

import {
  companyBasicsSchema,
  companyContactSchema,
  companyRegistrationSchema,
  companyServicesSchema,
} from "./company";
import { priceListSchema } from "./price-list";
import { vehicleSchema } from "./vehicle";

const reg = {
  name: "Marko Marković",
  email: "marko@example.com",
  phone: "064 123 4567",
  password: "lozinka123",
  passwordConfirm: "lozinka123",
  acceptTerms: true,
  companyName: "Brza selidba",
  cityId: "7c9e6679-7425-40de-944b-e07fc1f90ae7",
  pib: "",
  mb: "",
};

describe("companyRegistrationSchema", () => {
  it("prihvata ispravne podatke, PIB i MB su opcioni", () => {
    const r = companyRegistrationSchema.safeParse(reg);
    expect(r.success).toBe(true);
    expect(r.data?.pib).toBeNull();
  });

  it("PIB ima 9 cifara, MB 8", () => {
    expect(
      companyRegistrationSchema.safeParse({ ...reg, pib: "123 456 789", mb: "12345678" }).data?.pib,
    ).toBe("123456789");
    expect(companyRegistrationSchema.safeParse({ ...reg, pib: "12345" }).success).toBe(false);
    expect(companyRegistrationSchema.safeParse({ ...reg, mb: "1234567a" }).success).toBe(false);
  });

  it("traži grad i poklapanje lozinki", () => {
    expect(companyRegistrationSchema.safeParse({ ...reg, cityId: "" }).success).toBe(false);
    expect(
      companyRegistrationSchema.safeParse({ ...reg, passwordConfirm: "drugo123" }).success,
    ).toBe(false);
  });
});

describe("companyBasicsSchema", () => {
  it("traži opis od bar 20 znakova", () => {
    const base = { logoKey: null, coverKey: null };
    expect(companyBasicsSchema.safeParse({ ...base, description: "Kratko" }).success).toBe(false);
    expect(
      companyBasicsSchema.safeParse({
        ...base,
        description: "Selidbe po celom Beogradu, sa radnicima.",
      }).success,
    ).toBe(true);
  });
});

describe("companyServicesSchema", () => {
  const base = {
    baseAddress: "Bulevar oslobođenja 10, Novi Sad",
    baseLat: 45.25,
    baseLng: 19.84,
    serviceIds: ["7b0e6a8e-6a55-4b9a-9f2a-1c2d3e4f5a6b"],
    otherServices: "",
    serviceRadiusKm: 150,
    cargoCapabilities: [],
  };
  it("traži adresu baze sa koordinatama i dozvoljen krug", () => {
    expect(companyServicesSchema.safeParse(base).success).toBe(true);
    expect(companyServicesSchema.safeParse({ ...base, serviceRadiusKm: null }).success).toBe(true);
    expect(companyServicesSchema.safeParse({ ...base, serviceRadiusKm: 30 }).success).toBe(false);
    expect(companyServicesSchema.safeParse({ ...base, baseLat: null }).success).toBe(false);
  });
});

describe("companyContactSchema", () => {
  it("najviše 3 dodatna broja, svi ispravni", () => {
    const base = {
      name: "Firma",
      phone: "0641234567",
      email: "a@b.rs",
      pib: "",
      mb: "",
    };
    expect(companyContactSchema.safeParse({ ...base, extraPhones: ["0651234567"] }).success).toBe(
      true,
    );
    expect(companyContactSchema.safeParse({ ...base, extraPhones: ["12"] }).success).toBe(false);
    expect(
      companyContactSchema.safeParse({ ...base, extraPhones: Array(4).fill("0651234567") }).success,
    ).toBe(false);
  });
});

describe("vehicleSchema", () => {
  const v = {
    name: "Renault Master",
    plate: "bg-123-ab",
    payloadKg: 1400,
    volumeM3: "",
    lengthM: NaN,
    widthM: undefined,
    heightM: 1.9,
    bodyType: "VAN",
    hasLift: false,
    isRefrigerated: false,
    isActive: true,
    photos: [],
    documents: [{ type: "REGISTRATION", expiresAt: "2027-05-01" }],
  };

  it("prazna opciona polja postaju undefined, tablice velikim slovima", () => {
    const r = vehicleSchema.safeParse(v);
    expect(r.success).toBe(true);
    expect(r.data?.plate).toBe("BG-123-AB");
    expect(r.data?.volumeM3).toBeUndefined();
    expect(r.data?.lengthM).toBeUndefined();
  });

  it("dimenzije u metrima: 5 cm umesto 5 m se odbija sa objašnjenjem", () => {
    const r = vehicleSchema.safeParse({ ...v, lengthM: 0.05 });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0].message).toContain("metrima");
    expect(vehicleSchema.safeParse({ ...v, volumeM3: 1000 }).success).toBe(false);
  });

  it("nosivost je obavezna; dokument „Ostalo“ traži naziv", () => {
    expect(vehicleSchema.safeParse({ ...v, payloadKg: NaN }).success).toBe(false);
    expect(
      vehicleSchema.safeParse({ ...v, documents: [{ type: "OTHER", expiresAt: "2027-01-01" }] })
        .success,
    ).toBe(false);
  });
});

describe("priceListSchema", () => {
  it("celi dinari u razumnim granicama", () => {
    const ok = {
      baseCity: 3500,
      perKm: 75,
      workerPerHour: 1100,
      minPrice: 4000,
      perFloorNoLift: 300,
      assemblyFee: 2000,
      weekendPct: 20,
    };
    expect(priceListSchema.safeParse(ok).success).toBe(true);
    expect(priceListSchema.safeParse({ ...ok, weekendPct: 150 }).success).toBe(false);
    expect(priceListSchema.safeParse({ ...ok, baseCity: NaN }).success).toBe(false);
    expect(priceListSchema.safeParse({ ...ok, perKm: 75.5 }).success).toBe(false);
  });
});
