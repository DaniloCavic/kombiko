import type { Metadata } from "next";

import { DriverActions, DriverCreateForm } from "@/components/drivers/driver-forms";
import { OwnerDrivesToggle } from "@/components/drivers/owner-drives-toggle";
import { db } from "@/lib/db";
import { DRIVER_IDLE_MS } from "@/lib/driver-rules";
import { formatDate } from "@/lib/format";
import { requireActiveCompany } from "@/lib/permissions";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Vozači" };

/** 5B1: vlasnik pravi naloge vozača; vozač vidi samo svoje poslove (/vozac). */
export default async function DriversPage() {
  const { user, company } = await requireActiveCompany("/panel/vozaci");
  if (company.role !== "OWNER") {
    return <p className="text-muted-foreground">Vozače dodaje i menja vlasnik firme.</p>;
  }
  const now = new Date();
  const idleSince = new Date(now.getTime() - DRIVER_IDLE_MS);
  const me = await db.companyMember.findUnique({
    where: { companyId_userId: { companyId: company.companyId, userId: user.id } },
    select: { drives: true },
  });
  const drivers = await db.companyMember.findMany({
    where: { companyId: company.companyId, role: "DRIVER" },
    orderBy: [{ isActive: "desc" }, { createdAt: "asc" }],
    select: {
      id: true,
      isActive: true,
      user: {
        select: {
          name: true,
          email: true,
          phone: true,
          loginBlockedAt: true,
          sessions: {
            where: { expiresAt: { gt: now }, lastSeenAt: { gt: idleSince } },
            select: { id: true },
          },
        },
      },
    },
  });

  return (
    <div className="grid gap-6">
      <div className="grid gap-1">
        <h1 className="text-2xl font-semibold">Vozači</h1>
        <p className="text-muted-foreground text-sm">
          Vozač na telefonu vidi samo svoje poslove: adrese sa navigacijom, kontakt klijenta i
          tovarni list, i pritiska „Krenuo“ i „Završeno“. Ne vidi ponude, cene ni troškove. Nalog
          može biti prijavljen samo na jednom telefonu u isto vreme. Vozači se ne plaćaju – plaća se
          po kombiju.
        </p>
      </div>

      <section className="bg-card grid gap-2 rounded-xl border p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-semibold">I ja vozim</p>
          <span
            className={cn(
              "rounded-full px-2 py-0.5 text-xs font-medium",
              me?.drives ? "bg-emerald-100 text-emerald-900" : "bg-muted text-muted-foreground",
            )}
          >
            {me?.drives ? "Uključeno" : "Isključeno"}
          </span>
        </div>
        <p className="text-muted-foreground text-sm">
          Ako i sami vozite, uključite ovo: bićete u spisku vozača kad dodeljujete posao, a gore
          desno dobijate dugme „Vozač“ za vozački ekran (bez nove prijave). Panel možete da
          koristite sa više uređaja, ali vozački ekran može biti otvoren samo na jednom.
        </p>
        <OwnerDrivesToggle companyId={company.companyId} drives={!!me?.drives} />
      </section>

      <DriverCreateForm companyId={company.companyId} />

      {drivers.length === 0 ? (
        <p className="text-muted-foreground">Još nema vozača.</p>
      ) : (
        <ul className="grid gap-3">
          {drivers.map((d) => {
            const signedIn = d.user.sessions.length > 0;
            const recentBlock =
              d.user.loginBlockedAt &&
              now.getTime() - d.user.loginBlockedAt.getTime() < 7 * 24 * 60 * 60 * 1000
                ? d.user.loginBlockedAt
                : null;
            return (
              <li key={d.id} className="bg-card grid gap-3 rounded-xl border p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="grid gap-0.5">
                    <p className="font-semibold">{d.user.name}</p>
                    <p className="text-muted-foreground text-sm">
                      {d.user.phone ?? "bez telefona"} · {d.user.email}
                    </p>
                  </div>
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-xs font-medium",
                      !d.isActive
                        ? "bg-muted text-muted-foreground"
                        : signedIn
                          ? "bg-emerald-100 text-emerald-900"
                          : "bg-brand-surface text-brand",
                    )}
                  >
                    {!d.isActive ? "Isključen" : signedIn ? "Prijavljen" : "Nije prijavljen"}
                  </span>
                </div>
                {recentBlock ? (
                  <p className="rounded-lg bg-amber-50 p-2 text-sm text-amber-950">
                    Pokušaj prijave sa drugog uređaja: {formatDate(recentBlock)}{" "}
                    {recentBlock.toLocaleTimeString("sr-RS", {
                      timeZone: "Europe/Belgrade",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                    . Ako je vozač promenio telefon, odjavite ga sa svih uređaja.
                  </p>
                ) : null}
                <DriverActions
                  companyId={company.companyId}
                  driver={{
                    id: d.id,
                    name: d.user.name,
                    phone: d.user.phone ?? "",
                    isActive: d.isActive,
                    signedIn,
                  }}
                />
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
