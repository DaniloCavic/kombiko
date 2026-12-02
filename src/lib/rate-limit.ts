/**
 * Jednostavan rate limit u memoriji (SPEC 9: v1 u memoriji, kasnije Redis).
 * Radi po procesu – dovoljno za jedan Railway servis.
 */
export function createRateLimiter(options: { windowMs: number; max: number }) {
  const hits = new Map<string, { count: number; resetAt: number }>();

  return {
    check(key: string, now = Date.now()): { ok: boolean; retryAfterMs: number } {
      if (hits.size > 10_000) {
        for (const [k, v] of hits) if (v.resetAt <= now) hits.delete(k);
      }
      const entry = hits.get(key);
      if (!entry || entry.resetAt <= now) {
        hits.set(key, { count: 1, resetAt: now + options.windowMs });
        return { ok: true, retryAfterMs: 0 };
      }
      entry.count += 1;
      if (entry.count > options.max) return { ok: false, retryAfterMs: entry.resetAt - now };
      return { ok: true, retryAfterMs: 0 };
    },
  };
}

/** IP posetioca iza Railway proxy-ja (X-Real-IP), inače prvi iz X-Forwarded-For. */
export function clientIp(headers: Headers): string {
  return (
    headers.get("x-real-ip")?.trim() ||
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown"
  );
}
