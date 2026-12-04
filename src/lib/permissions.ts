import "server-only";

import { cookies, headers } from "next/headers";
import { notFound, redirect } from "next/navigation";

import { auth } from "@/lib/auth";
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
const STAFF_ROLES: MemberRole[] = ["OWNER", "DISPATCHER"];

/** Prisma uslov „korisnik je aktivan član panela firme“ (vlasnik ili dispečer, ne vozač). */
export function staffMembers(userId: string) {
  return { some: { userId, role: { in: STAFF_ROLES }, isActive: true } };
}

/** Prisma uslov za posao: „korisnik je aktivan vozač dodeljen ovom poslu“. */
export function assignedDriver(userId: string) {
  return { is: { userId, role: "DRIVER" as const, isActive: true } };
}

/** Prijava vozača ističe posle 12 h bez korišćenja (jedan uređaj po vozaču). */
export const DRIVER_IDLE_MS = 12 * 60 * 60 * 1000;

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
};

/** Aktivno članstvo vozača (ili null). Koristi panel da vozača preusmeri na /vozac. */
export async function getDriverMembership(userId: string) {
  return db.companyMember.findFirst({
    where: { userId, role: "DRIVER", isActive: true },
    select: { id: true, companyId: true, company: { select: { name: true } } },
  });
}

/**
 * Vozač i njegova firma. Prijava ističe posle 12 h bez korišćenja; svaki poziv beleži aktivnost
 * (najviše jednom u 5 minuta). Ostali korisnici dobijaju 404.
 */
export async function requireDriver(): Promise<DriverContext> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect(`${LOGIN_PATH}?next=/vozac`);
  const member = await getDriverMembership(session.user.id);
  if (!member) notFound();

  const row = await db.session.findUnique({
    where: { id: session.session.id },
    select: { lastSeenAt: true },
  });
  const now = Date.now();
  if (!row || now - row.lastSeenAt.getTime() > DRIVER_IDLE_MS) {
    await db.session.deleteMany({ where: { id: session.session.id } });
    redirect(`${LOGIN_PATH}?next=/vozac&istekla=1`);
  }
  if (now - row.lastSeenAt.getTime() > 5 * 60 * 1000) {
    await db.session.update({
      where: { id: session.session.id },
      data: { lastSeenAt: new Date(now) },
    });
  }

  const { user } = session;
  return {
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      emailVerified: user.emailVerified,
      phone: user.phone ?? null,
      role: "USER",
    },
    memberId: member.id,
    companyId: member.companyId,
    companyName: member.company.name,
  };
}
