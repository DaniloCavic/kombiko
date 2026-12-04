import { DriverProfile } from "@/components/driver-app/driver-profile";
import { requireDriver } from "@/lib/permissions";

export const dynamic = "force-dynamic";

export default async function DriverProfilePage() {
  const d = await requireDriver();
  return (
    <>
      <h1 className="text-xl font-semibold">Profil</h1>
      <p className="text-muted-foreground text-sm">{d.user.email}</p>
      <DriverProfile name={d.user.name} phone={d.user.phone ?? ""} />
    </>
  );
}
