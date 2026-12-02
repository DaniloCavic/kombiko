import { describe, expect, it } from "vitest";

import { clientIp, createRateLimiter } from "./rate-limit";

describe("createRateLimiter", () => {
  it("propušta do max zahteva u prozoru, pa blokira", () => {
    const limiter = createRateLimiter({ windowMs: 1000, max: 2 });
    expect(limiter.check("a", 0).ok).toBe(true);
    expect(limiter.check("a", 10).ok).toBe(true);
    const third = limiter.check("a", 20);
    expect(third.ok).toBe(false);
    expect(third.retryAfterMs).toBe(980);
    expect(limiter.check("b", 20).ok).toBe(true);
  });

  it("posle isteka prozora brojač kreće ispočetka", () => {
    const limiter = createRateLimiter({ windowMs: 1000, max: 1 });
    expect(limiter.check("a", 0).ok).toBe(true);
    expect(limiter.check("a", 500).ok).toBe(false);
    expect(limiter.check("a", 1000).ok).toBe(true);
  });
});

describe("clientIp", () => {
  it("čita X-Real-IP, pa X-Forwarded-For", () => {
    expect(clientIp(new Headers({ "x-real-ip": "1.2.3.4" }))).toBe("1.2.3.4");
    expect(clientIp(new Headers({ "x-forwarded-for": "5.6.7.8, 10.0.0.1" }))).toBe("5.6.7.8");
    expect(clientIp(new Headers())).toBe("unknown");
  });
});
