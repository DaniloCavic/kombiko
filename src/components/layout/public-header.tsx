import Link from "next/link";

import { Button } from "@/components/ui/button";

import { Logo } from "./logo";

const links = [
  { href: "/prevoz/beograd", label: "Prevoznici" },
  { href: "/kako-radi", label: "Kako radi" },
  { href: "/za-prevoznike", label: "Za prevoznike" },
  { href: "/cene", label: "Cene" },
];

export function PublicHeader() {
  return (
    <header className="bg-background/95 sticky top-0 z-40 border-b backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-4 px-4">
        <Logo />
        <nav className="text-muted-foreground ml-4 hidden items-center gap-5 text-sm md:flex">
          {links.map((link) => (
            <Link key={link.href} href={link.href} className="hover:text-foreground">
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <Button asChild variant="ghost" size="sm">
            <Link href="/prijava">Prijava</Link>
          </Button>
          <Button asChild size="sm">
            <Link href="/zatrazi-ponudu">Zatraži ponudu</Link>
          </Button>
        </div>
      </div>
    </header>
  );
}
