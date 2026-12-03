import { describe, expect, it } from "vitest";

import { canDo, isWithin24h, jobAddresses, sortDayJobs, weekDays, weekStart } from "./jobs";

describe("canDo", () => {
  it("prelazi statusa", () => {
    expect(canDo("SCHEDULED", "start")).toBe(true);
    expect(canDo("IN_PROGRESS", "start")).toBe(false);
    expect(canDo("IN_PROGRESS", "complete")).toBe(true);
    expect(canDo("DONE", "cancel")).toBe(false);
    expect(canDo("CANCELLED", "edit")).toBe(false);
  });
});

describe("nedelja", () => {
  it("počinje ponedeljkom", () => {
    expect(weekStart("2026-12-03")).toBe("2026-11-30"); // četvrtak
    expect(weekStart("2026-12-06")).toBe("2026-11-30"); // nedelja
    expect(weekStart("2026-11-30")).toBe("2026-11-30");
    expect(weekDays("2026-12-31")).toEqual([
      "2026-12-28",
      "2026-12-29",
      "2026-12-30",
      "2026-12-31",
      "2027-01-01",
      "2027-01-02",
      "2027-01-03",
    ]);
  });
});

describe("sortDayJobs", () => {
  it("po vremenu, bez vremena na kraju", () => {
    const t = (id: string, time: string | null, ms = 0) => ({ id, time, createdAt: new Date(ms) });
    const sorted = sortDayJobs([
      t("a", null, 1),
      t("b", "14:00"),
      t("c", "08:30"),
      t("d", null, 0),
    ]);
    expect(sorted.map((j) => j.id)).toEqual(["c", "b", "d", "a"]);
  });
});

describe("isWithin24h", () => {
  const now = new Date("2026-12-03T10:00:00+01:00");
  it("manje od 24 h pre termina", () => {
    expect(isWithin24h("2026-12-04", "09:00", now)).toBe(true);
    expect(isWithin24h("2026-12-04", "11:00", now)).toBe(false);
    expect(isWithin24h("2026-12-03", null, now)).toBe(true);
  });
});

describe("jobAddresses", () => {
  it("iz upita ili ručne", () => {
    expect(
      jobAddresses({
        addresses: null,
        request: { addresses: [{ kind: "PICKUP", address: "A" }] },
      }),
    ).toEqual([{ kind: "PICKUP", address: "A" }]);
    expect(jobAddresses({ addresses: [{ kind: "DROPOFF", address: "B" }], request: null })).toEqual(
      [{ kind: "DROPOFF", address: "B" }],
    );
    expect(jobAddresses({ addresses: "x" })).toEqual([]);
  });
});
