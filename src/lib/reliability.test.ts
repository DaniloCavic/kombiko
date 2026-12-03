import { describe, expect, it } from "vitest";

import {
  appointmentPassed,
  computeReliability,
  ratingStats,
  reliabilityLines,
} from "./reliability";

describe("computeReliability", () => {
  it("uklonjene prijave se ne broje, osporene se broje uz oznaku", () => {
    const r = computeReliability({
      completedJobs: 12,
      damages: [{ disputed: false }, { disputed: true }],
      incidents: [
        { kind: "COMPANY_NO_SHOW", status: "OPEN", disputed: true },
        { kind: "COMPANY_LATE_CANCEL", status: "DISMISSED", disputed: false },
        { kind: "CLIENT_NO_SHOW", status: "CONFIRMED", disputed: false },
        { kind: "CLIENT_LATE_CANCEL", status: "OPEN", disputed: false },
      ],
    });
    expect(r).toEqual({
      completedJobs: 12,
      damage: 2,
      damageDisputed: 1,
      companyCancels: 1,
      companyCancelsDisputed: 1,
      clientCancels: 2,
    });
    const lines = reliabilityLines(r).map((l) => l.text);
    expect(lines).toContain("12 završenih poslova preko Kombika");
    expect(lines).toContain("2 prijavljena oštećenja");
    expect(lines).toContain("2 posla otkazali klijenti");
  });

  it("čista firma", () => {
    const lines = reliabilityLines(
      computeReliability({ completedJobs: 1, damages: [], incidents: [] }),
    );
    expect(lines.map((l) => l.text)).toEqual([
      "1 završen posao preko Kombika",
      "Bez prijavljenih oštećenja",
      "Nijedno otkazivanje od strane firme",
    ]);
    expect(lines.every((l) => l.tone === "good")).toBe(true);
  });
});

describe("ratingStats", () => {
  it("prosek na dve decimale", () => {
    expect(ratingStats([])).toEqual({ avg: 0, count: 0 });
    expect(ratingStats([5, 4, 4])).toEqual({ avg: 4.33, count: 3 });
  });
});

describe("appointmentPassed", () => {
  it("posle dogovorenog vremena", () => {
    const now = new Date("2026-12-12T10:30:00+01:00");
    expect(appointmentPassed("2026-12-12", "10:00", now)).toBe(true);
    expect(appointmentPassed("2026-12-12", "11:00", now)).toBe(false);
    expect(appointmentPassed("2026-12-12", null, now)).toBe(false);
  });
});
