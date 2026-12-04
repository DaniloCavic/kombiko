import type { Metadata } from "next";

import { DriverShell } from "@/components/driver-app/driver-shell";
import { LoginAttemptAlert } from "@/components/driver-app/login-attempt-alert";
import { requireDriver } from "@/lib/permissions";

export const metadata: Metadata = { title: "Vozač", robots: { index: false } };

/** Vozačev ekran (5B1): samo dodeljeni poslovi, bez finansija firme. */
export default async function DriverLayout({ children }: LayoutProps<"/vozac">) {
  const d = await requireDriver();
  return (
    <DriverShell companyName={d.companyName} driverName={d.user.name} ownerMode={d.ownerMode}>
      <LoginAttemptAlert ownerMode={d.ownerMode} />
      {children}
    </DriverShell>
  );
}
