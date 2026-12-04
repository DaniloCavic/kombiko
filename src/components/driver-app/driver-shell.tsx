"use client";

import { ArrowLeftRight, ClipboardList, LogOut, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { ReactNode } from "react";

import { LogoMark } from "@/components/layout/logo";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import { leaveDriverMode } from "@/server/actions/driver-mode";

/** Jednostavan okvir vozačevog ekrana: firma, poslovi, profil, odjava (ili povratak u panel). */
export function DriverShell({
  companyName,
  driverName,
  ownerMode = false,
  children,
}: {
  companyName: string;
  driverName: string;
  /** Vlasnik koji vozi: umesto odjave ima prelazak u panel firme. */
  ownerMode?: boolean;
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
  const isActive = (href: string) =>
    href === "/vozac"
      ? pathname === "/vozac" || pathname.startsWith("/vozac/posao")
      : pathname.startsWith(href);
  return (
    <div className="bg-brand-surface/50 flex min-h-dvh">
      {/* Računar/tablet: bočni meni kao u panelu firme, samo sa dve stavke. */}
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r bg-white md:flex">
        <div className="flex h-14 items-center gap-2 border-b px-4">
          <LogoMark className="size-7" />
          <span className="text-brand font-semibold">Vozač</span>
        </div>
        <div className="border-b px-4 py-3 leading-tight">
          <p className="truncate text-sm font-semibold">{companyName}</p>
          <p className="text-muted-foreground truncate text-xs">{driverName}</p>
        </div>
        <nav className="grid gap-1 p-3" aria-label="Glavni meni">
          {tabs.map((t) => (
            <Link
              key={t.href}
              href={t.href}
              aria-current={isActive(t.href) ? "page" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-md px-3 py-2 text-sm",
                isActive(t.href)
                  ? "bg-brand text-white"
                  : "text-foreground/80 hover:bg-accent hover:text-accent-foreground",
              )}
            >
              <t.icon className="size-4" aria-hidden />
              {t.label}
            </Link>
          ))}
        </nav>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex h-14 items-center gap-3 border-b bg-white px-4">
          <LogoMark className="size-7 md:hidden" />
          <div className="min-w-0 flex-1 leading-tight md:hidden">
            <p className="truncate font-semibold">{companyName}</p>
            <p className="text-muted-foreground truncate text-xs">Vozač: {driverName}</p>
          </div>
          <div className="ml-auto">
            {ownerMode ? (
              <form action={leaveDriverMode}>
                <button
                  type="submit"
                  className="text-brand inline-flex items-center gap-1 rounded-md border px-2 py-1 text-sm font-medium"
                >
                  <ArrowLeftRight className="size-4" aria-hidden /> Vlasnik
                </button>
              </form>
            ) : (
              <button
                type="button"
                onClick={signOut}
                className="text-muted-foreground inline-flex items-center gap-1 text-sm"
              >
                <LogOut className="size-4" aria-hidden /> Odjava
              </button>
            )}
          </div>
        </header>
        <main className="mx-auto grid w-full max-w-2xl flex-1 content-start gap-4 px-4 py-4 pb-24 md:pb-8">
          {children}
        </main>
      </div>

      {/* Telefon: donji meni. */}
      <nav className="fixed inset-x-0 bottom-0 grid grid-cols-2 border-t bg-white md:hidden">
        {tabs.map((t) => (
          <Link
            key={t.href}
            href={t.href}
            className={cn(
              "flex flex-col items-center gap-0.5 py-2 text-xs",
              isActive(t.href) ? "text-brand font-semibold" : "text-muted-foreground",
            )}
          >
            <t.icon className="size-5" aria-hidden />
            {t.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
