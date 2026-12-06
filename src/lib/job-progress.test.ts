import { describe, expect, it } from "vitest";

import { jobProgress, nextDriverStep, type ProgressJob, reviewOpen } from "./job-progress";

const t = (h: number) => new Date(Date.UTC(2026, 11, 10, h));
const base: ProgressJob = {
  status: "SCHEDULED",
  createdAt: t(0),
  startedAt: null,
  arrivedAt: null,
  loadedAt: null,
  completedAt: null,
};

describe("jobProgress", () => {
  it("zakazan posao: samo prvi korak", () => {
    const p = jobProgress(base)!;
    expect(p.current).toBe("scheduled");
    expect(p.steps.map((s) => s.done)).toEqual([true, false, false, false, false]);
  });

  it("u toku: krenuo i stigao", () => {
    const p = jobProgress({ ...base, status: "IN_PROGRESS", startedAt: t(9), arrivedAt: t(10) })!;
    expect(p.current).toBe("arrived");
    expect(p.steps[2].at).toEqual(t(10));
    expect(p.steps[3].done).toBe(false);
  });

  it("završen bez međukoraka: svi koraci urađeni, preskočeni bez vremena", () => {
    const p = jobProgress({ ...base, status: "DONE", startedAt: t(9), completedAt: t(12) })!;
    expect(p.current).toBe("done");
    expect(p.steps.every((s) => s.done)).toBe(true);
    expect(p.steps[2].at).toBeNull();
    expect(p.steps[4].at).toEqual(t(12));
  });

  it("otkazan posao nema praćenje", () => {
    expect(jobProgress({ ...base, status: "CANCELLED" })).toBeNull();
  });
});

describe("nextDriverStep", () => {
  it("redom: stigao, utovareno, pa ništa", () => {
    expect(nextDriverStep({ status: "SCHEDULED", arrivedAt: null, loadedAt: null })).toBeNull();
    expect(nextDriverStep({ status: "IN_PROGRESS", arrivedAt: null, loadedAt: null })).toBe(
      "arrived",
    );
    expect(nextDriverStep({ status: "IN_PROGRESS", arrivedAt: t(1), loadedAt: null })).toBe(
      "loaded",
    );
    expect(nextDriverStep({ status: "IN_PROGRESS", arrivedAt: t(1), loadedAt: t(2) })).toBeNull();
  });
});

describe("reviewOpen", () => {
  it("30 dana od završetka", () => {
    const done = t(12);
    expect(reviewOpen(done, new Date(done.getTime() + 29 * 864e5))).toBe(true);
    expect(reviewOpen(done, new Date(done.getTime() + 30 * 864e5))).toBe(true);
    expect(reviewOpen(done, new Date(done.getTime() + 31 * 864e5))).toBe(false);
    expect(reviewOpen(null)).toBe(false);
  });
});
