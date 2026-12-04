import { describe, expect, it } from "vitest";

import { cashByDriver, percent, toCsv, vehicleStats } from "./stats";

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
    expect(toCsv(["a", "b"], [["x;y", 'r"e'], [1, null]])).toBe(
      '﻿a;b\r\n"x;y";"r""e"\r\n1;\r\n',
    );
  });
});
