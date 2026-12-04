import { describe, expect, it } from "vitest";

import {
  averageMinutes,
  cashByDriver,
  dailyCounts,
  formatDuration,
  percent,
  toCsv,
  vehicleStats,
} from "./stats";

describe("vehicleStats", () => {
  it("sabira po kombiju i dodaje „Bez kombija“ samo kad ima podataka", () => {
    const res = vehicleStats(
      [
        { id: "a", name: "Master" },
        { id: "b", name: "Ducato" },
      ],
      [
        { vehicleId: "a", driverId: null, paidAmount: 10000, paymentMethod: "CASH" },
        { vehicleId: "a", driverId: null, paidAmount: 5000, paymentMethod: "CASH" },
        { vehicleId: null, driverId: null, paidAmount: 3000, paymentMethod: "CASH" },
      ],
      [
        { vehicleId: "a", amount: 4000 },
        { vehicleId: "b", amount: 1000 },
      ],
    );
    expect(res).toEqual([
      { vehicleId: "a", name: "Master", jobs: 2, income: 15000, expenses: 4000, diff: 11000 },
      { vehicleId: "b", name: "Ducato", jobs: 0, income: 0, expenses: 1000, diff: -1000 },
      { vehicleId: null, name: "Bez kombija", jobs: 1, income: 3000, expenses: 0, diff: 3000 },
    ]);
  });
});

describe("cashByDriver", () => {
  it("deli gotovinu i uplate na račun po vozaču", () => {
    expect(
      cashByDriver([
        { vehicleId: null, driverId: "d1", paidAmount: 8000, paymentMethod: "CASH" },
        { vehicleId: null, driverId: "d1", paidAmount: 6000, paymentMethod: "BANK_TRANSFER" },
        { vehicleId: null, driverId: "d2", paidAmount: 9000, paymentMethod: "CASH" },
        { vehicleId: null, driverId: null, paidAmount: 1000, paymentMethod: "CASH" },
      ]),
    ).toEqual([
      { driverId: "d2", cash: 9000, bank: 0, other: 0, jobs: 1 },
      { driverId: "d1", cash: 8000, bank: 6000, other: 0, jobs: 2 },
    ]);
  });
});

describe("percent", () => {
  it("računa ceo procenat", () => {
    expect(percent(1, 3)).toBe(33);
    expect(percent(0, 0)).toBeNull();
  });
});

describe("toCsv", () => {
  it("koristi ; i navodnike kad treba", () => {
    expect(
      toCsv(
        ["a", "b"],
        [
          ["x;y", 'r"e'],
          [1, null],
        ],
      ),
    ).toBe('﻿a;b\r\n"x;y";"r""e"\r\n1;\r\n');
  });
});

describe("admin statistika", () => {
  it("dailyCounts popunjava i dane bez upita", () => {
    expect(
      dailyCounts(["2026-12-03", "2026-12-04", "2026-12-04", "2026-11-01"], "2026-12-04", 3),
    ).toEqual([
      { day: "2026-12-02", count: 0 },
      { day: "2026-12-03", count: 1 },
      { day: "2026-12-04", count: 2 },
    ]);
  });
  it("averageMinutes", () => {
    const t = new Date("2026-12-04T10:00:00Z");
    expect(
      averageMinutes([
        { from: t, to: new Date("2026-12-04T10:30:00Z") },
        { from: t, to: new Date("2026-12-04T11:30:00Z") },
      ]),
    ).toBe(60);
    expect(averageMinutes([])).toBeNull();
  });
  it("formatDuration", () => {
    expect(formatDuration(30)).toBe("30 min");
    expect(formatDuration(95)).toBe("1 h 35 min");
    expect(formatDuration(1500)).toBe("1 dan 1 h");
    expect(formatDuration(3000)).toBe("2 dana 2 h");
  });
});
