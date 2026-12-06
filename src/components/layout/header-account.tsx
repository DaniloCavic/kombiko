"use client";

import Link from "next/link";

import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";

/**
 * Javno zaglavlje: prijavljen korisnik vidi „Moj nalog“ umesto „Prijava“ (stranice ostaju statične).
 * /panel vodi firmu na panel, a nalog bez firme (klijenta) preusmerava na /moj-nalog.
 */
export function HeaderAccount() {
  const { data, isPending } = authClient.useSession();
  if (isPending) return <span className="w-16" aria-hidden />;
  const user = data?.user as { role?: string } | undefined;
  return (
    <Button asChild variant="ghost" size="sm">
      {user ? (
        <Link href={user.role === "ADMIN" ? "/admin" : "/panel"}>Moj nalog</Link>
      ) : (
        <Link href="/prijava">Prijava</Link>
      )}
    </Button>
  );
}
