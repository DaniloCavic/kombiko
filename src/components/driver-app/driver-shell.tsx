"use client";

import { ClipboardList, LogOut, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { ReactNode } from "react";

import { LogoMark } from "@/components/layout/logo";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

/** Jednostavan okvir vozačevog ekrana: firma, poslovi, profil, odjava. */
export function DriverShell({
  companyName,
  driverName,
  children,
}: {
  companyName: string;
  driverName: string;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  async function signOut() {
    await authClient.signOut();
    router.push("/prijava");
    router.refresh();
  }
  const tabs = [
    { href: "/vozac", label: "Poslovi", icon: ClipboardList },
    { href: "/vozac/profil", label: "Profil", icon: UserRound },
  ];
  return (
    <div className="bg-muted/40 flex min-h-dvh flex-col">
      <header className="bg-card sticky top-0 z-10 flex items-center gap-3 border-b px-4 py-3">
        <LogoMark className="size-7" />
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate font-semibold">{companyName}</p>
          <p className="text-muted-foreground truncate text-xs">Vozač: {driverName}</p>
        </div>
        <button
          type="button"
          onClick={signOut}
          className="text-muted-foreground inline-flex items-center gap-1 text-sm"
        >
          <LogOut className="size-4" aria-hidden /> Odjava
        </button>
      </header>
      <main className="mx-auto grid w-full max-w-2xl flex-1 content-start gap-4 px-4 py-4 pb-24">
        {children}
      </main>
      <nav className="bg-card fixed inset-x-0 bottom-0 grid grid-cols-2 border-t">
        {tabs.map((t) => {
          const active = t.href === "/vozac" ? pathname === "/vozac" : pathname.startsWith(t.href);
          return (
            <Link
              key={t.href}
              href={t.href}
              className={cn(
                "flex flex-col items-center gap-0.5 py-2 text-xs",
                active ? "text-brand font-semibold" : "text-muted-foreground",
              )}
            >
              <t.icon className="size-5" aria-hidden />
              {t.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
