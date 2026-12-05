"use client";

import { Building2, Check, LogOut, Plus, Shield, UserRound } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { authClient } from "@/lib/auth-client";
import { setActiveCompany } from "@/server/actions/company";

export type MenuCompanies = { activeId: string; list: { id: string; name: string }[] };

export function UserMenu({
  name,
  email,
  isAdmin,
  companies,
}: {
  name: string;
  email: string;
  isAdmin: boolean;
  /** Firme korisnika (samo u panelu firme): prelazak između firmi i „Dodaj firmu“. */
  companies?: MenuCompanies;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function switchTo(id: string) {
    startTransition(async () => {
      await setActiveCompany(id);
      router.refresh();
    });
  }

  async function signOut() {
    await authClient.signOut();
    router.push("/prijava");
    router.refresh();
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" className="gap-2">
          <UserRound aria-hidden />
          <span className="max-w-32 truncate">{name}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel>
          <span className="block truncate">{name}</span>
          <span className="text-muted-foreground block truncate text-xs font-normal">{email}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {isAdmin ? (
          <>
            <DropdownMenuItem asChild>
              <Link href="/admin">
                <Shield aria-hidden /> Admin panel
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href="/panel">
                <UserRound aria-hidden /> Panel firme
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
          </>
        ) : null}
        {companies ? (
          <>
            {companies.list.length > 1 ? (
              <>
                <DropdownMenuLabel className="text-muted-foreground text-xs font-normal">
                  Moje firme
                </DropdownMenuLabel>
                {companies.list.map((c) => (
                  <DropdownMenuItem
                    key={c.id}
                    disabled={pending}
                    onSelect={() => c.id !== companies.activeId && switchTo(c.id)}
                  >
                    {c.id === companies.activeId ? (
                      <Check aria-hidden />
                    ) : (
                      <Building2 aria-hidden />
                    )}
                    <span className="truncate">{c.name}</span>
                  </DropdownMenuItem>
                ))}
              </>
            ) : null}
            <DropdownMenuItem asChild>
              <Link href="/panel/firme/nova">
                <Plus aria-hidden /> Dodaj još jednu firmu
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
          </>
        ) : null}
        <DropdownMenuItem asChild>
          <Link href="/panel/nalog">
            <UserRound aria-hidden /> Moj nalog
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={signOut}>
          <LogOut aria-hidden /> Odjava
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
