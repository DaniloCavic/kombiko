"use client";

import { MoreHorizontal } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

import { isNavItemActive, type NavItem, navBySection, type NavSection } from "./nav-config";

const rootHref: Record<NavSection, string> = { panel: "/panel", admin: "/admin" };

/** Bočni meni (tablet i računar). */
export function SideNav({ section }: { section: NavSection }) {
  const pathname = usePathname();
  const items = navBySection[section];

  return (
    <nav className="grid gap-1 p-3" aria-label="Glavni meni">
      {items.map((item) => {
        const active = isNavItemActive(item.href, pathname, rootHref[section]);
        const content = (
          <>
            <item.icon className="size-4" aria-hidden />
            <span>{item.label}</span>
            {!item.ready ? (
              <Badge variant="outline" className="ml-auto text-[10px] font-normal">
                uskoro
              </Badge>
            ) : null}
          </>
        );
        const base = "flex items-center gap-3 rounded-md px-3 py-2 text-sm";
        return item.ready ? (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              base,
              active
                ? "bg-brand text-white"
                : "text-foreground/80 hover:bg-accent hover:text-accent-foreground",
            )}
          >
            {content}
          </Link>
        ) : (
          <span key={item.href} className={cn(base, "text-muted-foreground cursor-not-allowed")}>
            {content}
          </span>
        );
      })}
    </nav>
  );
}

function BottomNavLink({ item, active }: { item: NavItem; active: boolean }) {
  const inner = (
    <>
      <item.icon className="size-5" aria-hidden />
      <span>{item.label}</span>
    </>
  );
  const base = "flex flex-1 flex-col items-center gap-1 py-2 text-[11px]";
  if (!item.ready) {
    return <span className={cn(base, "text-muted-foreground/60")}>{inner}</span>;
  }
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={cn(base, active ? "text-brand font-semibold" : "text-muted-foreground")}
    >
      {inner}
    </Link>
  );
}

/** Donji meni na telefonu: 4 glavne stavke + „Više". */
export function BottomNav({ section }: { section: NavSection }) {
  const pathname = usePathname();
  const items = navBySection[section];
  const primary = items.filter((item) => item.mobile);
  const rest = items.filter((item) => !item.mobile);

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 flex border-t bg-white pb-[env(safe-area-inset-bottom)] md:hidden"
      aria-label="Glavni meni"
    >
      {primary.map((item) => (
        <BottomNavLink
          key={item.href}
          item={item}
          active={isNavItemActive(item.href, pathname, rootHref[section])}
        />
      ))}
      {rest.length > 0 ? (
        <DropdownMenu>
          <DropdownMenuTrigger className="text-muted-foreground flex flex-1 flex-col items-center gap-1 py-2 text-[11px]">
            <MoreHorizontal className="size-5" aria-hidden />
            <span>Više</span>
          </DropdownMenuTrigger>
          <DropdownMenuContent side="top" align="end" className="w-56">
            {rest.map((item) =>
              item.ready ? (
                <DropdownMenuItem key={item.href} asChild>
                  <Link href={item.href}>
                    <item.icon aria-hidden />
                    {item.label}
                  </Link>
                </DropdownMenuItem>
              ) : (
                <DropdownMenuItem key={item.href} disabled>
                  <item.icon aria-hidden />
                  {item.label}
                  <span className="ml-auto text-[10px]">uskoro</span>
                </DropdownMenuItem>
              ),
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null}
    </nav>
  );
}
