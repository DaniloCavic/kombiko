import { DriverProfile } from "@/components/driver-app/driver-profile";
import { AppToolsCard } from "@/components/pwa/app-tools";
import { requireDriver } from "@/lib/permissions";

export const dynamic = "force-dynamic";

export default async function DriverProfilePage() {
  const d = await requireDriver();
  return (
    <>
      <h1 className="text-xl font-semibold">Profil</h1>
      <p className="text-muted-foreground text-sm">{d.user.email}</p>
      <AppToolsCard driver />
      <DriverProfile
        name={d.user.name}
        phone={d.user.phone ?? ""}
        mode={d.ownerMode ? "account" : "driver"}
        password={!d.ownerMode}
      />
      {d.ownerMode ? (
        <p className="text-muted-foreground text-sm">
          Ovo su podaci Vašeg naloga – isti su u panelu i kad vozite. Lozinku menjate u panelu, u
          meniju naloga gore desno → „Moj nalog“.
        </p>
      ) : null}
    </>
  );
}
