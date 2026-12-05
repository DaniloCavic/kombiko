import type { ReactNode } from "react";

import { BottomNav, SideNav } from "./app-nav";
import { Logo } from "./logo";
import type { NavSection } from "./nav-config";
import { type MenuCompanies, UserMenu } from "./user-menu";

/** Okvir za panel firme i admin panel: bočni meni na računaru, donji na telefonu. */
export function AppShell({
  section,
  user,
  sidebarTop,
  banner,
  counts,
  headerExtra,
  companies,
  children,
}: {
  section: NavSection;
  user: { name: string; email: string; isAdmin: boolean };
  sidebarTop?: ReactNode;
  banner?: ReactNode;
  /** Brojači uz stavke menija, po href-u (npr. novi upiti). */
  counts?: Record<string, number>;
  /** Dodatak u zaglavlju pre menija naloga (npr. prekidač Vlasnik ⇄ Vozač). */
  headerExtra?: ReactNode;
  /** Firme korisnika za meni naloga (panel firme). */
  companies?: MenuCompanies;
  children: ReactNode;
}) {
  const home = section === "admin" ? "/admin" : "/panel";
  return (
    <div className="bg-brand-surface/50 flex min-h-dvh flex-1">
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r bg-white md:flex">
        <div className="flex h-14 items-center border-b px-4">
          <Logo href={home} />
          {section === "admin" ? (
            <span className="bg-brand-accent/15 text-brand ml-2 rounded px-1.5 py-0.5 text-xs font-medium">
              admin
            </span>
          ) : null}
        </div>
        {sidebarTop ? <div className="border-b px-4 py-3">{sidebarTop}</div> : null}
        <div className="flex-1 overflow-y-auto">
          <SideNav section={section} counts={counts} />
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b bg-white px-4">
          <Logo href={home} className="md:hidden" />
          <div className="ml-auto flex items-center gap-2">
            {headerExtra}
            <UserMenu
              name={user.name}
              email={user.email}
              isAdmin={user.isAdmin}
              companies={companies}
            />
          </div>
        </header>
        {banner}
        {sidebarTop ? (
          <div className="border-b bg-white px-4 py-2 md:hidden">{sidebarTop}</div>
        ) : null}
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 pb-24 md:pb-8">{children}</main>
      </div>

      <BottomNav section={section} counts={counts} />
    </div>
  );
}
