import "server-only";

import { cookies, headers } from "next/headers";
import { notFound, redirect } from "next/navigation";

import { auth } from "@/lib/auth";
import { DRIVER_IDLE_MS } from "@/lib/driver-rules";
import { db } from "@/lib/db";
import { type FeatureKey, hasFeature, type SubscriptionLike } from "@/lib/plans";

/**
 * Provere prava na serveru (SPEC 9). Svaka Server Action, API ruta i zaštićena stranica
 * poziva bar jednu od ovih funkcija pre nego što pročita ili izmeni podatke.
 *
 * Pravilo: ako korisnik nema pravo na tuđu firmu, ponašamo se kao da ona ne postoji (404),
 * da se preko izmenjenog URL-a ne bi moglo zaključiti šta postoji.
 */

export const ACTIVE_COMPANY_COOKIE = "kombiko_company";
export const LOGIN_PATH = "/prijava";

export type CurrentUser = {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  phone: string | null;
  role: "USER" | "ADMIN";
};

/** Uloge u panelu firme. Vozač (DRIVER) nije u panelu – ima svoj ekran /vozac (requireDriver). */
export type MemberRole = "OWNER" | "DISPATCHER";
export const STAFF_ROLES: MemberRole[] = ["OWNER", "DISPATCHER"];

/** Prisma uslov „korisnik je aktivan član panela firme“ (vlasnik ili dispečer, ne vozač). */
export function staffMembers(userId: string) {
  return { some: { userId, role: { in: STAFF_ROLES }, isActive: true } };
}

/** Prisma uslov „član vozi“: nalog vozača ili vlasnik/dispečer sa uključenim „I ja vozim“. */
export const DRIVING_MEMBER = { OR: [{ role: "DRIVER" as const }, { drives: true }] };

/** Prisma uslov za posao: „korisnik je aktivan vozač (ili vlasnik koji vozi) dodeljen ovom poslu“. */
export function assignedDriver(userId: string) {
  return { is: { userId, isActive: true, ...DRIVING_MEMBER } };
}

export { DRIVER_IDLE_MS } from "@/lib/driver-rules";

export type CompanyMembership = {
  companyId: string;
  companyName: string;
  companySlug: string;
  role: MemberRole;
};

/** Greška kad Pro funkcija nije dostupna u paketu firme. UI je prikazuje kao poruku. */
export class FeatureNotAvailableError extends Error {
  readonly feature: FeatureKey;
  constructor(feature: FeatureKey) {
    super("Ova funkcija je dostupna u Pro paketu.");
    this.name = "FeatureNotAvailableError";
    this.feature = feature;
  }
}

/** Trenutni korisnik ili null. Ne preusmerava. */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;
  const { user } = session;
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    emailVerified: user.emailVerified,
    phone: user.phone ?? null,
    role: user.role === "ADMIN" ? "ADMIN" : "USER",
  };
}

/** Prijavljen korisnik ili preusmerenje na prijavu. */
export async function requireUser(options?: { returnTo?: string }): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) {
    const target = options?.returnTo
      ? `${LOGIN_PATH}?next=${encodeURIComponent(options.returnTo)}`
      : LOGIN_PATH;
    redirect(target);
  }
  return user;
}

/** Samo admin. Ostali dobijaju 404 (admin panel se ne otkriva). */
export async function requireAdmin(): Promise<CurrentUser> {
  const user = await requireUser({ returnTo: "/admin" });
  if (user.role !== "ADMIN") notFound();
  return user;
}

/** Sva članstva korisnika u firmama (korisnik može imati više firmi). */
export async function getMemberships(userId: string): Promise<CompanyMembership[]> {
  const rows = await db.companyMember.findMany({
    where: { userId, role: { in: STAFF_ROLES }, isActive: true },
    orderBy: { createdAt: "asc" },
    select: {
      role: true,
      company: { select: { id: true, name: true, slug: true } },
    },
  });
  return rows.map((row) => ({
    companyId: row.company.id,
    companyName: row.company.name,
    companySlug: row.company.slug,
    role: row.role as MemberRole,
  }));
}

/**
 * Uloga korisnika u firmi bez preusmeravanja (za API rute koje vraćaju JSON).
 * Admin ima pristup svakoj firmi.
 */
export async function getCompanyAccess(
  user: CurrentUser,
  companyId: string,
): Promise<MemberRole | "ADMIN" | null> {
  if (!companyId) return null;
  const membership = await db.companyMember.findUnique({
    where: { companyId_userId: { companyId, userId: user.id } },
    select: { role: true, isActive: true },
  });
  if (membership && membership.isActive && membership.role !== "DRIVER") return membership.role;
  return user.role === "ADMIN" ? "ADMIN" : null;
}

/**
 * Proverava da je prijavljen korisnik član date firme (opciono sa određenom ulogom).
 * Admin ima pristup svakoj firmi. Inače 404.
 */
export async function requireCompanyMember(
  companyId: string,
  options?: { roles?: MemberRole[] },
): Promise<{ user: CurrentUser; role: MemberRole | "ADMIN" }> {
  const user = await requireUser();
  if (!companyId) notFound();

  const row = await db.companyMember.findUnique({
    where: { companyId_userId: { companyId, userId: user.id } },
    select: { role: true, isActive: true },
  });
  // Vozač nije član panela: za njega firma „ne postoji“ (vidi samo svoje poslove preko requireDriver).
  const membership = row && row.isActive && row.role !== "DRIVER" ? row.role : null;

  if (!membership) {
    if (user.role === "ADMIN") return { user, role: "ADMIN" };
    notFound();
  }
  if (options?.roles && !options.roles.includes(membership)) notFound();

  return { user, role: membership };
}

/**
 * Aktivna firma u panelu. Korisnik sa više firmi bira firmu, izbor se pamti u kolačiću.
 * Vraća null ako korisnik još nema nijednu firmu.
 */
export async function getActiveCompany(
  user: CurrentUser,
): Promise<{ active: CompanyMembership | null; memberships: CompanyMembership[] }> {
  const memberships = await getMemberships(user.id);
  if (memberships.length === 0) return { active: null, memberships };

  const preferred = (await cookies()).get(ACTIVE_COMPANY_COOKIE)?.value;
  const active = memberships.find((m) => m.companyId === preferred) ?? memberships[0];
  return { active, memberships };
}

/**
 * Prijavljen korisnik i njegova aktivna firma; bez firme → /panel (tamo dodaje firmu).
 * Koristi se na stranicama panela koje rade nad jednom firmom.
 */
export async function requireActiveCompany(returnTo = "/panel") {
  const user = await requireUser({ returnTo });
  const { active, memberships } = await getActiveCompany(user);
  if (!active) redirect("/panel");
  return { user, company: active, memberships };
}

/** Baca FeatureNotAvailableError ako paket firme ne uključuje funkciju. */
export async function requireFeature(
  company: { id: string; subscription?: SubscriptionLike | null },
  feature: FeatureKey,
): Promise<void> {
  const subscription =
    company.subscription !== undefined
      ? company.subscription
      : await db.subscription.findUnique({
          where: { companyId: company.id },
          select: { planCode: true, status: true },
        });

  if (!hasFeature(subscription, feature)) {
    throw new FeatureNotAvailableError(feature);
  }
}

export type DriverContext = {
  user: CurrentUser;
  memberId: string;
  companyId: string;
  companyName: string;
  /** Vlasnik/dispečer u vozačkom režimu (može da se vrati u panel). */
  ownerMode: boolean;
};

/**
 * Članstvo sa kojim korisnik vozi (nalog vozača ili „I ja vozim“), ili null.
 * Kod više firmi prednost ima firma izabrana u panelu.
 */
export async function getDriverMembership(userId: string, preferredCompanyId?: string) {
  const rows = await db.companyMember.findMany({
    where: { userId, isActive: true, ...DRIVING_MEMBER },
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      role: true,
      companyId: true,
      driverSessionId: true,
      company: { select: { name: true } },
    },
  });
  return rows.find((r) => r.companyId === preferredCompanyId) ?? rows[0] ?? null;
}

/** Stranica na koju ide vlasnik kad je vozački ekran već otvoren na drugom uređaju. */
export const DRIVER_MODE_BUSY_PATH = "/panel/vozacki-ekran";

export type DriverResolution =
  | { ok: true; ctx: DriverContext }
  | { ok: false; reason: "signed_out" | "not_driver" | "idle" | "busy" };

/**
 * Proverava vozača bez preusmeravanja (za API rute). Pravila:
 * - nalog vozača: prijava ističe posle 12 h bez korišćenja (jedan uređaj se proverava pri prijavi);
 * - vlasnik koji vozi: nalog može biti otvoren na više uređaja, ali vozački ekran samo na jednom.
 *   Ekran „drži“ sesija koja ga je poslednja otvorila dok je aktivna (12 h). Pokušaj sa drugog
 *   uređaja se odbija i beleži (prvi uređaj dobija obaveštenje) kad je `notify` uključen.
 */
export async function resolveDriver(options?: { notify?: boolean }): Promise<DriverResolution> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { ok: false, reason: "signed_out" };
  const preferred = (await cookies()).get(ACTIVE_COMPANY_COOKIE)?.value;
  const member = await getDriverMembership(session.user.id, preferred);
  if (!member) return { ok: false, reason: "not_driver" };
  const ownerMode = member.role !== "DRIVER";
  const sessionId = session.session.id;

  const row = await db.session.findUnique({
    where: { id: sessionId },
    select: { lastSeenAt: true },
  });
  if (!row) return { ok: false, reason: "signed_out" };
  const now = Date.now();
  const idle = now - row.lastSeenAt.getTime() > DRIVER_IDLE_MS;

  if (!ownerMode && idle) {
    await db.session.deleteMany({ where: { id: sessionId } });
    return { ok: false, reason: "idle" };
  }
  if (ownerMode && member.driverSessionId !== sessionId) {
    const holder = member.driverSessionId
      ? await db.session.findUnique({
          where: { id: member.driverSessionId },
          select: { expiresAt: true, lastSeenAt: true },
        })
      : null;
    const holderLive =
      !!holder &&
      holder.expiresAt.getTime() > now &&
      now - holder.lastSeenAt.getTime() <= DRIVER_IDLE_MS;
    // Uslovno preuzimanje: ako je u međuvremenu drugi uređaj uzeo ekran, ovaj se odbija.
    const claimed =
      !holderLive &&
      (
        await db.companyMember.updateMany({
          where: { id: member.id, driverSessionId: member.driverSessionId },
          data: { driverSessionId: sessionId },
        })
      ).count === 1;
    // Isti uređaj može istovremeno da proveri više puta (raspored i stranica) – tada je već njegov.
    const ownNow =
      claimed ||
      (
        await db.companyMember.findUnique({
          where: { id: member.id },
          select: { driverSessionId: true },
        })
      )?.driverSessionId === sessionId;
    if (!ownNow) {
      if (options?.notify) {
        await db.companyMember.update({
          where: { id: member.id },
          data: { driverModeBlockedAt: new Date(now) },
        });
      }
      return { ok: false, reason: "busy" };
    }
  }
  if (idle || now - row.lastSeenAt.getTime() > 5 * 60 * 1000) {
    await db.session.update({ where: { id: sessionId }, data: { lastSeenAt: new Date(now) } });
  }

  const { user } = session;
  return {
    ok: true,
    ctx: {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        emailVerified: user.emailVerified,
        phone: user.phone ?? null,
        role: user.role === "ADMIN" ? "ADMIN" : "USER",
      },
      memberId: member.id,
      companyId: member.companyId,
      companyName: member.company.name,
      ownerMode,
    },
  };
}

/** Vozač (ili vlasnik koji vozi) i njegova firma; inače preusmerenje ili 404. */
export async function requireDriver(): Promise<DriverContext> {
  const r = await resolveDriver({ notify: true });
  if (r.ok) return r.ctx;
  switch (r.reason) {
    case "signed_out":
      redirect(`${LOGIN_PATH}?next=/vozac`);
    case "idle":
      redirect(`${LOGIN_PATH}?next=/vozac&istekla=1`);
    case "busy":
      redirect(DRIVER_MODE_BUSY_PATH);
    case "not_driver":
      notFound();
  }
}
