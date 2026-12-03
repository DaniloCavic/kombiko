import { describe, expect, it } from "vitest";

import { eligible, type MatchCandidate, type MatchRequest, selectRecipients } from "./matching";

const ns = { lat: 45.2671, lng: 19.8335 };
const bg = { lat: 44.8125, lng: 20.4612 };
const nis = { lat: 43.3209, lng: 21.8958 };

const c = (id: string, p: Partial<MatchCandidate> = {}): MatchCandidate => ({
  id,
  base: ns,
  radiusKm: 100,
  serviceIds: ["selidba"],
  capabilities: [],
  hasActiveVehicle: true,
  priority: false,
  ratingAvg: 0,
  ratingCount: 0,
  recentRequests24h: 0,
  avgResponseMinutes: null,
  ...p,
});

const req: MatchRequest = { points: [ns, nis], serviceTypeId: "selidba", requiredCapabilities: [] };

describe("eligible", () => {
  it("pokriva preuzimanje ili dostavu", () => {
    expect(eligible(c("a"), req)).toBe(true);
    expect(eligible(c("a", { base: nis, radiusKm: 30 }), req)).toBe(true); // dostava u Nišu
    expect(eligible(c("a", { base: bg, radiusKm: 30 }), req)).toBe(false);
    expect(eligible(c("a", { base: bg, radiusKm: null }), req)).toBe(true); // cela Srbija
  });

  it("usluga, sposobnosti i aktivno vozilo", () => {
    expect(eligible(c("a", { serviceIds: ["roba"] }), req)).toBe(false);
    expect(eligible(c("a"), { ...req, requiredCapabilities: ["refrigerated"] })).toBe(false);
    expect(
      eligible(c("a", { capabilities: ["refrigerated", "covered"] }), {
        ...req,
        requiredCapabilities: ["refrigerated"],
      }),
    ).toBe(true);
    expect(eligible(c("a", { hasActiveVehicle: false }), req)).toBe(false);
  });
});

describe("selectRecipients", () => {
  it("prednost, pa ocena, pa brzina odgovora; najviše N", () => {
    const list = [
      c("ocena-49", { ratingAvg: 4.9, ratingCount: 30 }),
      c("pro", { priority: true, ratingAvg: 4.1, ratingCount: 3 }),
      c("nova"), // bez ocena = 4,0
      c("ocena-45-brza", { ratingAvg: 4.5, ratingCount: 10, avgResponseMinutes: 15 }),
      c("ocena-45-spora", { ratingAvg: 4.5, ratingCount: 10, avgResponseMinutes: 240 }),
    ];
    expect(selectRecipients(list, req, 3)).toEqual(["pro", "ocena-49", "ocena-45-brza"]);
    expect(selectRecipients(list, req, 10)).toEqual([
      "pro",
      "ocena-49",
      "ocena-45-brza",
      "ocena-45-spora",
      "nova",
    ]);
  });

  it("rotacija: firma sa ≥ 5 upita u 24 h ide na kraj, i kad je Pro", () => {
    const list = [c("pro-pun", { priority: true, recentRequests24h: 5 }), c("obicna"), c("druga")];
    expect(selectRecipients(list, req, 2)).toEqual(["druga", "obicna"]);
    expect(selectRecipients(list, req, 3).at(-1)).toBe("pro-pun");
  });

  it("lokalna firma ide ispred udaljene, i kad udaljena ima Pro i bolju ocenu", () => {
    const local = c("ns-lokal", { priority: false, ratingAvg: 4.2, ratingCount: 5 });
    const far = c("bg-pro", {
      base: bg,
      radiusKm: null,
      priority: true,
      ratingAvg: 5,
      ratingCount: 50,
    });
    expect(selectRecipients([far, local], req, 3)).toEqual(["ns-lokal", "bg-pro"]);
  });

  it("niko ne odgovara → prazna lista", () => {
    expect(selectRecipients([c("a", { serviceIds: [] })], req, 3)).toEqual([]);
  });
});
