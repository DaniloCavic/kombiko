import { beforeEach, describe, expect, it, vi } from "vitest";

// ── Mock-ovi: sesija, baza, Next.js navigacija i kolačići ──────────────────────
const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  memberFindUnique: vi.fn(),
  memberFindMany: vi.fn(),
  subscriptionFindUnique: vi.fn(),
  cookieGet: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({ auth: { api: { getSession: mocks.getSession } } }));
vi.mock("@/lib/db", () => ({
  db: {
    companyMember: { findUnique: mocks.memberFindUnique, findMany: mocks.memberFindMany },
    subscription: { findUnique: mocks.subscriptionFindUnique },
  },
}));
vi.mock("next/headers", () => ({
  headers: async () => new Headers(),
  cookies: async () => ({ get: mocks.cookieGet }),
}));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT:${url}`);
  },
  notFound: () => {
    throw new Error("NOT_FOUND");
  },
}));

import {
  FeatureNotAvailableError,
  getActiveCompany,
  getCurrentUser,
  requireAdmin,
  requireCompanyMember,
  requireFeature,
  requireUser,
} from "./permissions";

function sessionFor(user: Partial<{ id: string; role: string; phone: string | null }>) {
  return {
    session: { id: "s1" },
    user: {
      id: "u1",
      name: "Marko",
      email: "marko@example.com",
      emailVerified: true,
      phone: null,
      role: "USER",
      ...user,
    },
  };
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("getCurrentUser / requireUser", () => {
  it("vraća null bez sesije", async () => {
    mocks.getSession.mockResolvedValue(null);
    await expect(getCurrentUser()).resolves.toBeNull();
  });

  it("preusmerava na prijavu bez sesije, uz povratnu adresu", async () => {
    mocks.getSession.mockResolvedValue(null);
    await expect(requireUser()).rejects.toThrow("REDIRECT:/prijava");
    await expect(requireUser({ returnTo: "/panel/upiti" })).rejects.toThrow(
      "REDIRECT:/prijava?next=%2Fpanel%2Fupiti",
    );
  });

  it("vraća korisnika sa ulogom; nepoznata uloga postaje USER", async () => {
    mocks.getSession.mockResolvedValue(sessionFor({ role: "nesto" }));
    const user = await requireUser();
    expect(user).toMatchObject({ id: "u1", role: "USER" });
  });
});

describe("requireAdmin", () => {
  it("propušta admina", async () => {
    mocks.getSession.mockResolvedValue(sessionFor({ role: "ADMIN" }));
    await expect(requireAdmin()).resolves.toMatchObject({ role: "ADMIN" });
  });

  it("običnom korisniku vraća 404", async () => {
    mocks.getSession.mockResolvedValue(sessionFor({ role: "USER" }));
    await expect(requireAdmin()).rejects.toThrow("NOT_FOUND");
  });

  it("neprijavljenog šalje na prijavu", async () => {
    mocks.getSession.mockResolvedValue(null);
    await expect(requireAdmin()).rejects.toThrow("REDIRECT:/prijava?next=%2Fadmin");
  });
});

describe("requireCompanyMember", () => {
  it("propušta člana firme i vraća ulogu", async () => {
    mocks.getSession.mockResolvedValue(sessionFor({}));
    mocks.memberFindUnique.mockResolvedValue({ role: "OWNER", isActive: true });
    await expect(requireCompanyMember("c1")).resolves.toMatchObject({ role: "OWNER" });
    expect(mocks.memberFindUnique).toHaveBeenCalledWith(
      expect.objectContaining({ where: { companyId_userId: { companyId: "c1", userId: "u1" } } }),
    );
  });

  it("tuđa firma → 404", async () => {
    mocks.getSession.mockResolvedValue(sessionFor({}));
    mocks.memberFindUnique.mockResolvedValue(null);
    await expect(requireCompanyMember("tudja")).rejects.toThrow("NOT_FOUND");
  });

  it("prazan companyId → 404 bez upita u bazu", async () => {
    mocks.getSession.mockResolvedValue(sessionFor({}));
    await expect(requireCompanyMember("")).rejects.toThrow("NOT_FOUND");
    expect(mocks.memberFindUnique).not.toHaveBeenCalled();
  });

  it("pogrešna uloga → 404", async () => {
    mocks.getSession.mockResolvedValue(sessionFor({}));
    mocks.memberFindUnique.mockResolvedValue({ role: "DISPATCHER", isActive: true });
    await expect(requireCompanyMember("c1", { roles: ["OWNER"] })).rejects.toThrow("NOT_FOUND");
  });

  it("vozač nije član panela → 404", async () => {
    mocks.getSession.mockResolvedValue(sessionFor({}));
    mocks.memberFindUnique.mockResolvedValue({ role: "DRIVER", isActive: true });
    await expect(requireCompanyMember("c1")).rejects.toThrow("NOT_FOUND");
  });

  it("deaktiviran član → 404", async () => {
    mocks.getSession.mockResolvedValue(sessionFor({}));
    mocks.memberFindUnique.mockResolvedValue({ role: "OWNER", isActive: false });
    await expect(requireCompanyMember("c1")).rejects.toThrow("NOT_FOUND");
  });

  it("admin ima pristup svakoj firmi", async () => {
    mocks.getSession.mockResolvedValue(sessionFor({ role: "ADMIN" }));
    mocks.memberFindUnique.mockResolvedValue(null);
    await expect(requireCompanyMember("c1")).resolves.toMatchObject({ role: "ADMIN" });
  });

  it("neprijavljen → prijava", async () => {
    mocks.getSession.mockResolvedValue(null);
    await expect(requireCompanyMember("c1")).rejects.toThrow("REDIRECT:/prijava");
  });
});

describe("getActiveCompany", () => {
  const user = {
    id: "u1",
    name: "Marko",
    email: "m@example.com",
    emailVerified: true,
    phone: null,
    role: "USER" as const,
  };
  const rows = [
    { role: "OWNER", company: { id: "c1", name: "Kombi BG", slug: "kombi-bg" } },
    { role: "OWNER", company: { id: "c2", name: "Kombi NS", slug: "kombi-ns" } },
  ];

  it("bez firmi vraća null", async () => {
    mocks.memberFindMany.mockResolvedValue([]);
    await expect(getActiveCompany(user)).resolves.toEqual({ active: null, memberships: [] });
  });

  it("bez kolačića bira prvu firmu", async () => {
    mocks.memberFindMany.mockResolvedValue(rows);
    mocks.cookieGet.mockReturnValue(undefined);
    const { active, memberships } = await getActiveCompany(user);
    expect(active?.companyId).toBe("c1");
    expect(memberships).toHaveLength(2);
  });

  it("poštuje izbor iz kolačića", async () => {
    mocks.memberFindMany.mockResolvedValue(rows);
    mocks.cookieGet.mockReturnValue({ value: "c2" });
    await expect(getActiveCompany(user)).resolves.toMatchObject({
      active: { companyId: "c2" },
    });
  });

  it("ignoriše kolačić sa tuđom firmom", async () => {
    mocks.memberFindMany.mockResolvedValue(rows);
    mocks.cookieGet.mockReturnValue({ value: "tudja-firma" });
    await expect(getActiveCompany(user)).resolves.toMatchObject({
      active: { companyId: "c1" },
    });
  });
});

describe("requireFeature", () => {
  it("propušta Pro funkciju na TRIAL-u", async () => {
    await expect(
      requireFeature(
        { id: "c1", subscription: { planCode: "PRO", status: "TRIAL" } },
        "pdf_offers",
      ),
    ).resolves.toBeUndefined();
  });

  it("baca FeatureNotAvailableError na Osnovnom paketu", async () => {
    await expect(
      requireFeature(
        { id: "c1", subscription: { planCode: "BASIC", status: "ACTIVE" } },
        "advanced_stats",
      ),
    ).rejects.toBeInstanceOf(FeatureNotAvailableError);
  });

  it("učitava pretplatu iz baze kad nije prosleđena", async () => {
    mocks.subscriptionFindUnique.mockResolvedValue({ planCode: "PRO", status: "EXPIRED" });
    await expect(requireFeature({ id: "c1" }, "gallery_30")).rejects.toBeInstanceOf(
      FeatureNotAvailableError,
    );
    expect(mocks.subscriptionFindUnique).toHaveBeenCalled();
  });
});
