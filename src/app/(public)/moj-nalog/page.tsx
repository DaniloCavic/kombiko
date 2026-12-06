import { Building2, MailWarning, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { ResendVerification } from "@/app/(auth)/resend-verification";
import { DeleteClientAccount } from "@/components/client/delete-account";
import { RequestHistoryCard } from "@/components/client/request-history-card";
import { DriverProfile } from "@/components/driver-app/driver-profile";
import { Button } from "@/components/ui/button";
import { canReview, splitHistory } from "@/lib/client-history";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/permissions";
import { clientHistory } from "@/server/queries/client-history";

export const metadata: Metadata = { title: "Moj nalog", robots: { index: false, follow: false } };

/**
 * Nalog klijenta (Sprint 8): upiti i prevozi u toku sa statusima, istorija sa ocenama i
 * prijavama, ocenjivanje u roku od 30 dana, podaci i lozinka. Sve se vezuje po potvrđenom emailu.
 */
export default async function ClientAccountPage() {
  const user = await requireUser({ returnTo: "/moj-nalog" });
  const [items, membership] = await Promise.all([
    user.emailVerified ? clientHistory(user.email) : Promise.resolve([]),
    db.companyMember.findFirst({ where: { userId: user.id }, select: { id: true } }),
  ]);
  // „Sada“ za rok ocene; stranica je dinamička (zavisi od prijave).
  const now = new Date();
  const { active, past } = splitHistory(items);
  const toReview = past.filter((r) => canReview(r, now)).length;
  const firstName = user.name.split(" ")[0];

  return (
    <div className="mx-auto grid max-w-2xl gap-6 px-4 py-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Zdravo, {firstName}</h1>
          <p className="text-muted-foreground text-sm">{user.email}</p>
        </div>
        <Button asChild>
          <Link href="/zatrazi-ponudu">
            <Plus aria-hidden /> Novi upit
          </Link>
        </Button>
      </div>

      {membership || user.role === "ADMIN" ? (
        <Link
          href={user.role === "ADMIN" ? "/admin" : "/panel"}
          className="bg-card flex items-center gap-3 rounded-xl border p-4 text-sm font-medium"
        >
          <Building2 className="text-brand-accent size-5" aria-hidden />
          {user.role === "ADMIN" ? "Admin panel" : "Panel firme"}
        </Link>
      ) : null}

      {!user.emailVerified ? (
        <section className="grid gap-2 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm">
          <p className="flex items-center gap-2 font-semibold">
            <MailWarning className="size-5" aria-hidden /> Potvrdite email adresu
          </p>
          <p>Upite i prevoze prikazujemo tek kada potvrdite da je adresa {user.email} Vaša.</p>
          <ResendVerification email={user.email} />
        </section>
      ) : null}

      <section className="grid gap-3" aria-labelledby="active-title">
        <h2 id="active-title" className="text-lg font-semibold">
          U toku
        </h2>
        {active.length ? (
          <ul className="grid gap-3">
            {active.map((r) => (
              <RequestHistoryCard key={r.id} item={r} now={now} />
            ))}
          </ul>
        ) : (
          <p className="text-muted-foreground text-sm">
            Nemate upite ni prevoze u toku.{" "}
            <Link href="/" className="text-brand underline">
              Pronađite prevoznika
            </Link>
            .
          </p>
        )}
      </section>

      <section className="grid gap-3" aria-labelledby="past-title">
        <h2 id="past-title" className="text-lg font-semibold">
          Istorija
          {toReview ? (
            <span className="bg-brand-accent/15 text-brand ml-2 rounded-full px-2 py-0.5 text-xs font-medium">
              Za ocenu: {toReview}
            </span>
          ) : null}
        </h2>
        {past.length ? (
          <ul className="grid gap-3">
            {past.map((r) => (
              <RequestHistoryCard key={r.id} item={r} now={now} />
            ))}
          </ul>
        ) : (
          <p className="text-muted-foreground text-sm">
            Ovde će biti završeni prevozi, Vaše ocene i odgovori firmi.
          </p>
        )}
      </section>

      <section className="grid gap-3" aria-labelledby="settings-title">
        <h2 id="settings-title" className="text-lg font-semibold">
          Podaci i lozinka
        </h2>
        <p className="text-muted-foreground text-sm">
          Ime i telefon se automatski popunjavaju kada šaljete upit.
        </p>
        <DriverProfile name={user.name} phone={user.phone ?? ""} mode="account" />
      </section>

      {!membership ? (
        <section className="bg-card grid gap-2 rounded-xl border p-4 text-sm">
          <h2 className="font-semibold">Imate kombi?</h2>
          <p className="text-muted-foreground">
            Dodajte svoju firmu i primajte upite klijenata. Prvih 30 dana je besplatno.
          </p>
          <Button asChild variant="outline" className="w-fit">
            <Link href="/panel/firme/nova">Dodaj firmu</Link>
          </Button>
        </section>
      ) : null}

      {!membership && user.role !== "ADMIN" ? (
        <section className="grid gap-2 border-t pt-4" aria-labelledby="delete-title">
          <h2 id="delete-title" className="text-sm font-semibold">
            Brisanje naloga
          </h2>
          <DeleteClientAccount />
        </section>
      ) : null}
    </div>
  );
}
