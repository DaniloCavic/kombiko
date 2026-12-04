import "server-only";

import webpush from "web-push";

import { db } from "@/lib/db";
import { STAFF_ROLES } from "@/lib/permissions";

export type PushPayload = { title: string; body: string; url: string; tag?: string };

let configured: boolean | undefined;

/** VAPID ključevi iz varijabli; bez njih push je isključen (ništa se ne šalje, bez greške). */
export function pushConfigured(): boolean {
  if (configured !== undefined) return configured;
  const pub = process.env.VAPID_PUBLIC_KEY || process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const priv = process.env.VAPID_PRIVATE_KEY;
  if (!pub || !priv) {
    configured = false;
    return configured;
  }
  webpush.setVapidDetails(process.env.VAPID_SUBJECT || "mailto:podrska@kombiko.rs", pub, priv);
  configured = true;
  return configured;
}

/** Šalje obaveštenje na sve uređaje datih korisnika; istekle pretplate (404/410) briše. */
export async function sendPushToUsers(userIds: string[], payload: PushPayload): Promise<number> {
  if (!userIds.length || !pushConfigured()) return 0;
  const subs = await db.pushSubscription.findMany({ where: { userId: { in: userIds } } });
  let sent = 0;
  await Promise.all(
    subs.map(async (s) => {
      try {
        await webpush.sendNotification(
          { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
          JSON.stringify(payload),
          { TTL: 60 * 60 * 24, urgency: "high" },
        );
        sent += 1;
        await db.pushSubscription.update({ where: { id: s.id }, data: { lastUsedAt: new Date() } });
      } catch (e) {
        const status = (e as { statusCode?: number }).statusCode;
        if (status === 404 || status === 410) {
          await db.pushSubscription.delete({ where: { id: s.id } }).catch(() => undefined);
        } else {
          console.error("[push] Slanje nije uspelo:", status ?? e);
        }
      }
    }),
  );
  return sent;
}

/** Vlasnici i dispečeri firme (aktivni). */
export async function sendPushToCompanyStaff(companyId: string, payload: PushPayload) {
  if (!pushConfigured()) return 0;
  const members = await db.companyMember.findMany({
    where: { companyId, role: { in: STAFF_ROLES }, isActive: true },
    select: { userId: true },
  });
  return sendPushToUsers(
    members.map((m) => m.userId),
    payload,
  );
}

/** Push ne sme da obori glavni tok (upit, ponuda): greške se samo upisuju u log. */
export function pushSafely(p: Promise<unknown>): Promise<void> {
  return p.then(
    () => undefined,
    (e) => console.error("[push]", e),
  );
}
