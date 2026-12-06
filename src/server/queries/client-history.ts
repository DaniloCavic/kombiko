import "server-only";

import { db } from "@/lib/db";

/**
 * Istorija klijenta (Sprint 8): svi upiti poslati sa ove email adrese, i pre registracije.
 * Poziva se samo za potvrđen email – inače bi bilo ko ko upiše tuđu adresu video tuđe upite.
 */
export async function clientHistory(email: string) {
  return db.request.findMany({
    where: { customerEmail: email.trim().toLowerCase() },
    orderBy: { createdAt: "desc" },
    take: 200,
    select: {
      id: true,
      publicToken: true,
      status: true,
      date: true,
      timeFrom: true,
      flexible: true,
      createdAt: true,
      serviceType: { select: { name: true } },
      city: { select: { name: true } },
      addresses: { orderBy: { position: "asc" }, select: { kind: true, address: true } },
      _count: { select: { offers: true } },
      offers: {
        where: { status: "ACCEPTED" },
        select: { amount: true, company: { select: { name: true, slug: true } } },
      },
      job: {
        select: {
          status: true,
          date: true,
          createdAt: true,
          startedAt: true,
          arrivedAt: true,
          loadedAt: true,
          completedAt: true,
          reviewToken: true,
          cancelReason: true,
          company: { select: { name: true, slug: true } },
          review: {
            select: {
              rating: true,
              comment: true,
              reply: true,
              createdAt: true,
              damageReported: true,
            },
          },
          incidents: {
            orderBy: { createdAt: "asc" },
            select: { id: true, kind: true, status: true, reply: true, objectionToken: true },
          },
        },
      },
    },
  });
}

export type ClientHistoryItem = Awaited<ReturnType<typeof clientHistory>>[number];
