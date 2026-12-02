import {
  Building2,
  CalendarDays,
  ClipboardList,
  CreditCard,
  Inbox,
  Route,
  LayoutDashboard,
  type LucideIcon,
  MessageSquareText,
  Receipt,
  Settings2,
  Star,
  Tags,
  Truck,
  Users,
  Wallet,
} from "lucide-react";

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  /** false = stranica još nije napravljena; prikazuje se kao „uskoro". */
  ready: boolean;
  /** Prikaz u donjem meniju na telefonu (najviše 4; ostalo ide u „Više"). */
  mobile?: boolean;
};

// Donji meni (mobile) prikazuje stavke koje već rade; od Sprinta 3 tu idu Upiti, Kalendar i Poslovi.
export const panelNav: NavItem[] = [
  { href: "/panel", label: "Početna", icon: LayoutDashboard, ready: true, mobile: true },
  { href: "/panel/upiti", label: "Upiti", icon: Inbox, ready: false },
  { href: "/panel/kalendar", label: "Kalendar", icon: CalendarDays, ready: false },
  { href: "/panel/poslovi", label: "Poslovi", icon: ClipboardList, ready: false },
  { href: "/panel/ture", label: "Prazne ture", icon: Route, ready: false },
  { href: "/panel/vozila", label: "Vozila", icon: Truck, ready: true, mobile: true },
  { href: "/panel/cenovnik", label: "Cenovnik", icon: Tags, ready: true, mobile: true },
  { href: "/panel/klijenti", label: "Klijenti", icon: Users, ready: false },
  { href: "/panel/troskovi", label: "Troškovi", icon: Wallet, ready: false },
  { href: "/panel/ocene", label: "Ocene", icon: Star, ready: false },
  { href: "/panel/profil", label: "Profil firme", icon: Building2, ready: true, mobile: true },
  { href: "/panel/paket", label: "Paket", icon: CreditCard, ready: false },
];

export const adminNav: NavItem[] = [
  { href: "/admin", label: "Pregled", icon: LayoutDashboard, ready: true, mobile: true },
  { href: "/admin/firme", label: "Firme", icon: Building2, ready: true, mobile: true },
  { href: "/admin/upiti", label: "Upiti i poslovi", icon: Inbox, ready: false, mobile: true },
  { href: "/admin/ocene", label: "Ocene", icon: MessageSquareText, ready: false },
  { href: "/admin/pretplate", label: "Pretplate", icon: Receipt, ready: false, mobile: true },
  { href: "/admin/sifarnici", label: "Šifarnici", icon: Settings2, ready: false },
];

export const navBySection = { panel: panelNav, admin: adminNav } as const;
export type NavSection = keyof typeof navBySection;

/** Da li je stavka aktivna za datu putanju („/panel" samo tačno, ostale i podstranice). */
export function isNavItemActive(href: string, pathname: string, rootHref: string): boolean {
  if (href === rootHref) return pathname === rootHref;
  return pathname === href || pathname.startsWith(`${href}/`);
}
