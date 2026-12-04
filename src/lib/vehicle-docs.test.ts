import { describe, expect, it } from "vitest";

import { daysBetween, docReminderDue } from "./vehicle-docs";

describe("daysBetween", () => {
  it("broji dane preko meseca i promene vremena", () => {
    expect(daysBetween("2026-12-04", "2026-12-04")).toBe(0);
    expect(daysBetween("2026-12-04", "2027-01-03")).toBe(30);
    expect(daysBetween("2027-03-27", "2027-03-29")).toBe(2);
    expect(daysBetween("2026-12-05", "2026-12-04")).toBe(-1);
  });
});

describe("docReminderDue", () => {
  it("šalje 30, 7 i 1 dan pre isteka, svaki jednom", () => {
    expect(docReminderDue(45, null)).toBeNull();
    expect(docReminderDue(30, null)).toBe(30);
    expect(docReminderDue(29, 30)).toBeNull();
    expect(docReminderDue(7, 30)).toBe(7);
    expect(docReminderDue(5, 7)).toBeNull();
    expect(docReminderDue(1, 7)).toBe(1);
    expect(docReminderDue(0, 1)).toBeNull();
  });
  it("ako je cron propustio dan, šalje najbliži prag", () => {
    expect(docReminderDue(3, null)).toBe(7);
    expect(docReminderDue(0, 30)).toBe(1);
  });
  it("ne šalje za istekle dokumente", () => {
    expect(docReminderDue(-1, null)).toBeNull();
  });
});
