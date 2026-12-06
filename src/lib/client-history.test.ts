import { describe, expect, it } from "vitest";

import { canReview, type HistoryRequest, isActiveRequest, splitHistory } from "./client-history";

const day = 864e5;
const done = new Date(Date.UTC(2026, 11, 1, 12));
const req = (over: Partial<HistoryRequest> = {}): HistoryRequest => ({
  status: "NEW",
  createdAt: done,
  job: null,
  ...over,
});
const job = (over: Partial<NonNullable<HistoryRequest["job"]>> = {}) => ({
  status: "DONE" as const,
  date: done,
  completedAt: done,
  reviewToken: "tok",
  review: null,
  ...over,
});

describe("isActiveRequest", () => {
  it("čeka ponude ili je prevoz zakazan/u toku", () => {
    expect(isActiveRequest(req())).toBe(true);
    expect(isActiveRequest(req({ status: "OFFERS" }))).toBe(true);
    expect(isActiveRequest(req({ status: "ACCEPTED" }))).toBe(true);
    expect(isActiveRequest(req({ status: "ACCEPTED", job: job({ status: "IN_PROGRESS" }) }))).toBe(
      true,
    );
  });
  it("završen, otkazan ili istekao ide u istoriju", () => {
    expect(isActiveRequest(req({ status: "ACCEPTED", job: job() }))).toBe(false);
    expect(isActiveRequest(req({ status: "ACCEPTED", job: job({ status: "CANCELLED" }) }))).toBe(
      false,
    );
    expect(isActiveRequest(req({ status: "EXPIRED" }))).toBe(false);
    expect(isActiveRequest(req({ status: "CANCELLED" }))).toBe(false);
  });
});

describe("canReview", () => {
  const accepted = (j = job()) => req({ status: "ACCEPTED", job: j });
  it("završen i neocenjen u roku od 30 dana", () => {
    expect(canReview(accepted(), new Date(done.getTime() + 10 * day))).toBe(true);
    expect(canReview(accepted(), new Date(done.getTime() + 31 * day))).toBe(false);
  });
  it("već ocenjen ili nije završen", () => {
    expect(canReview(accepted(job({ review: { rating: 5 } })), done)).toBe(false);
    expect(canReview(accepted(job({ status: "IN_PROGRESS" })), done)).toBe(false);
    expect(canReview(accepted(job({ reviewToken: null })), done)).toBe(false);
  });
  it("bez vremena završetka računa od datuma posla", () => {
    expect(canReview(accepted(job({ completedAt: null })), new Date(done.getTime() + day))).toBe(
      true,
    );
  });
});

describe("splitHistory", () => {
  it("deli na u toku i istoriju, čuva redosled", () => {
    const a = req();
    const b = req({ status: "EXPIRED" });
    const c = req({ status: "OFFERS" });
    expect(splitHistory([a, b, c])).toEqual({ active: [a, c], past: [b] });
  });
});
