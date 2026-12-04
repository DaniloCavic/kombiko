import { describe, expect, it } from "vitest";

import { vehicleStatuses } from "./vehicle-status";

const v = (id: string, isActive: boolean, day: number) => ({
  id,
  isActive,
  createdAt: new Date(Date.UTC(2026, 0, day)),
});

describe("vehicleStatuses", () => {
  it("marks newest active vehicles over the limit as unpaid", () => {
    const r = vehicleStatuses([v("c", true, 3), v("a", true, 1), v("b", true, 2)], {
      status: "ACTIVE",
      limit: 2,
    });
    expect(r).toEqual({ a: "PAID", b: "PAID", c: "UNPAID" });
  });

  it("inactive vehicle waits for top-up only when no slot is free", () => {
    expect(
      vehicleStatuses([v("a", true, 1), v("b", false, 2)], { status: "ACTIVE", limit: 1 }),
    ).toEqual({ a: "PAID", b: "WAITING" });
    expect(
      vehicleStatuses([v("a", true, 1), v("b", false, 2)], { status: "ACTIVE", limit: 2 }),
    ).toEqual({ a: "PAID", b: "OFF" });
  });

  it("trial has no limit; expired marks active vehicles", () => {
    expect(
      vehicleStatuses([v("a", true, 1), v("b", false, 2)], { status: "TRIAL", limit: null }),
    ).toEqual({ a: "TRIAL", b: "OFF" });
    expect(
      vehicleStatuses([v("a", true, 1), v("b", false, 2)], { status: "EXPIRED", limit: null }),
    ).toEqual({ a: "EXPIRED", b: "OFF" });
  });
});
