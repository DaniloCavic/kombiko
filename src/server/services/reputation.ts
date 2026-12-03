import "server-only";

import { db } from "@/lib/db";
import {
  computeReliability,
  ratingStats,
  type Reliability,
  RELIABILITY_MONTHS,
} from "@/lib/reliability";
import { getSetting } from "@/lib/settings";

function since(): Date {
  const d = new Date();
  d.setMonth(d.getMonth() - RELIABILITY_MONTHS);
  return d;
}

/** Ponovo računa prosek i broj ocena firme (samo vidljive ocene). */
export async function recomputeRating(companyId: string): Promise<void> {
  const rows = await db.review.findMany({
    where: { companyId, isHidden: false },
    select: { rating: true },
  });
  const { avg, count } = ratingStats(rows.map((r) => r.rating));
  await db.company.update({
    where: { id: companyId },
    data: { ratingAvg: avg, ratingCount: count },
  });
}

/** Pouzdanost (K9) za više firmi odjednom. */
export async function reliabilityFor(companyIds: string[]): Promise<Map<string, Reliability>> {
  const out = new Map<string, Reliability>();
  if (!companyIds.length) return out;
  const from = since();
  const [done, damages, incidents] = await Promise.all([
    db.job.groupBy({
      by: ["companyId"],
      where: { companyId: { in: companyIds }, status: "DONE", requestId: { not: null } },
      _count: { _all: true },
    }),
    db.review.findMany({
      where: {
        companyId: { in: companyIds },
        damageReported: true,
        isHidden: false,
        createdAt: { gte: from },
      },
      select: { companyId: true, disputes: { where: { status: "OPEN" }, select: { id: true } } },
    }),
    db.incident.findMany({
      where: { companyId: { in: companyIds }, createdAt: { gte: from } },
      select: {
        companyId: true,
        kind: true,
        status: true,
        disputes: { where: { status: "OPEN" }, select: { id: true } },
      },
    }),
  ]);
  for (const id of companyIds) {
    out.set(
      id,
      computeReliability({
        completedJobs: done.find((d) => d.companyId === id)?._count._all ?? 0,
        damages: damages
          .filter((d) => d.companyId === id)
          .map((d) => ({ disputed: d.disputes.length > 0 })),
        incidents: incidents
          .filter((i) => i.companyId === id)
          .map((i) => ({ kind: i.kind, status: i.status, disputed: i.disputes.length > 0 })),
      }),
    );
  }
  return out;
}

/** Poslednje vidljive ocene firmi (za poređenje ponuda). */
export async function latestReviewsFor(companyIds: string[], perCompany = 2) {
  const rows = await db.review.findMany({
    where: { companyId: { in: companyIds }, isHidden: false },
    orderBy: { createdAt: "desc" },
    take: companyIds.length * 20,
    select: {
      id: true,
      companyId: true,
      rating: true,
      comment: true,
      authorName: true,
      reply: true,
      damageReported: true,
      createdAt: true,
      isReported: true,
    },
  });
  const out = new Map<string, typeof rows>();
  for (const r of rows) {
    const list = out.get(r.companyId) ?? [];
    if (list.length < perCompany) list.push(r);
    out.set(r.companyId, list);
  }
  return out;
}

/**
 * F7/A4: broj je blokiran ako ima ≥ `clientNoShowLimit` važećih slučajeva „klijent nije bio /
 * otkazao u poslednji čas“ posle poslednjeg skidanja blokade.
 */
export async function isPhoneBlocked(phone: string): Promise<boolean> {
  const [unblock, limit] = await Promise.all([
    db.phoneUnblock.findUnique({ where: { phone }, select: { unblockedAt: true } }),
    getSetting<number>("clientNoShowLimit", 2),
  ]);
  const count = await db.incident.count({
    where: {
      customerPhone: phone,
      kind: { in: ["CLIENT_NO_SHOW", "CLIENT_LATE_CANCEL"] },
      status: { not: "DISMISSED" },
      ...(unblock ? { createdAt: { gt: unblock.unblockedAt } } : {}),
    },
  });
  return count >= limit;
}

/** A4: brojevi koji su trenutno blokirani (za admin listu), sa brojem slučajeva i poslednjim datumom. */
export async function blockedPhones(): Promise<{ phone: string; count: number; lastAt: Date }[]> {
  const [incidents, unblocks, limit] = await Promise.all([
    db.incident.findMany({
      where: {
        customerPhone: { not: null },
        kind: { in: ["CLIENT_NO_SHOW", "CLIENT_LATE_CANCEL"] },
        status: { not: "DISMISSED" },
      },
      select: { customerPhone: true, createdAt: true },
    }),
    db.phoneUnblock.findMany({ select: { phone: true, unblockedAt: true } }),
    getSetting<number>("clientNoShowLimit", 2),
  ]);
  const since = new Map(unblocks.map((u) => [u.phone, u.unblockedAt]));
  const byPhone = new Map<string, { count: number; lastAt: Date }>();
  for (const i of incidents) {
    const phone = i.customerPhone!;
    const after = since.get(phone);
    if (after && i.createdAt <= after) continue;
    const cur = byPhone.get(phone) ?? { count: 0, lastAt: i.createdAt };
    cur.count += 1;
    if (i.createdAt > cur.lastAt) cur.lastAt = i.createdAt;
    byPhone.set(phone, cur);
  }
  return [...byPhone.entries()]
    .filter(([, v]) => v.count >= limit)
    .map(([phone, v]) => ({ phone, ...v }))
    .sort((a, b) => b.lastAt.getTime() - a.lastAt.getTime());
}
