import "server-only";

import { db } from "@/lib/db";
import { DRIVER_IDLE_MS } from "@/lib/driver-rules";

export type DriverSignInBlock = { code: "DRIVER_ALREADY_SIGNED_IN" | "DRIVER_INACTIVE" } | null;

/**
 * Jedan uređaj po vozaču (odluka 4.12.2026.). Poziva se pre nego što se napravi nova sesija:
 * - nalog koji nije vozač → bez ograničenja;
 * - isključen vozač → ne može da se prijavi;
 * - vozač koji je već prijavljen na drugom uređaju (aktivan u poslednjih 12 h) → odbijeno,
 *   a prvom uređaju se beleži pokušaj (loginBlockedAt) da bi ga video na ekranu.
 * Stare (neaktivne) sesije vozača se brišu, pa nova prijava prolazi.
 */
export async function checkDriverSignIn(
  userId: string,
  now = new Date(),
): Promise<DriverSignInBlock> {
  const memberships = await db.companyMember.findMany({
    where: { userId },
    select: { role: true, isActive: true },
  });
  const driver = memberships.filter((m) => m.role === "DRIVER");
  if (driver.length === 0) return null;
  // Isti nalog je i član panela neke firme (vlasnik/dispečer) – pravilo za vozače ne važi.
  if (memberships.some((m) => m.role !== "DRIVER" && m.isActive)) return null;
  if (!driver.some((m) => m.isActive)) return { code: "DRIVER_INACTIVE" };

  const idleSince = new Date(now.getTime() - DRIVER_IDLE_MS);
  const live = await db.session.count({
    where: { userId, expiresAt: { gt: now }, lastSeenAt: { gt: idleSince } },
  });
  if (live > 0) {
    await db.user.update({ where: { id: userId }, data: { loginBlockedAt: now } });
    return { code: "DRIVER_ALREADY_SIGNED_IN" };
  }
  await db.session.deleteMany({ where: { userId } });
  return null;
}

/** „Odjavi sa svih uređaja“ – briše sve sesije vozača. */
export async function signOutEverywhere(userId: string) {
  await db.session.deleteMany({ where: { userId } });
  await db.user.update({ where: { id: userId }, data: { loginBlockedAt: null } });
}
