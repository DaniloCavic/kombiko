import type { Metadata } from "next";

import { DriverProfile } from "@/components/driver-app/driver-profile";
import { AppToolsCard } from "@/components/pwa/app-tools";
import { requireUser } from "@/lib/permissions";

export const metadata: Metadata = { title: "Moj nalog" };

/** Lični podaci vlasnika/dispečera (ime i prezime, telefon) i promena lozinke. */
export default async function AccountPage() {
  const user = await requireUser({ returnTo: "/panel/nalog" });
  return (
    <div className="grid max-w-xl gap-4">
      <div className="grid gap-1">
        <h1 className="text-2xl font-semibold">Moj nalog</h1>
        <p className="text-muted-foreground text-sm">
          {user.email}. Vaše ime i telefon važe i kad vozite: klijent ih vidi uz posao koji vam je
          dodeljen. Podaci firme su na stranici Profil firme.
        </p>
      </div>
      <AppToolsCard />
      <DriverProfile name={user.name} phone={user.phone ?? ""} mode="account" />
    </div>
  );
}
