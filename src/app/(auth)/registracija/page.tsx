import type { Metadata } from "next";
import Link from "next/link";

import { cn } from "@/lib/utils";
import { getCatalog } from "@/server/queries/company";

import { ClientSignUpForm } from "./client-sign-up-form";
import { SignUpForm } from "./sign-up-form";

export const metadata: Metadata = { title: "Registracija" };

// Lista gradova dolazi iz baze, a baza nije dostupna tokom build-a na Railway-u.
export const dynamic = "force-dynamic";

/** Registracija: klijent (?tip=klijent, opciono &email=) ili prevoznik (podrazumevano). */
export default async function SignUpPage({ searchParams }: PageProps<"/registracija">) {
  const { tip, email } = await searchParams;
  const client = tip === "klijent";
  const tab = (active: boolean) =>
    cn(
      "flex-1 rounded-md px-3 py-2 text-center text-sm font-medium",
      active ? "bg-brand text-white" : "text-muted-foreground hover:text-foreground",
    );
  return (
    <div className="grid gap-4">
      <nav className="bg-card flex gap-1 rounded-lg border p-1" aria-label="Vrsta naloga">
        <Link
          href="/registracija?tip=klijent"
          className={tab(client)}
          aria-current={client ? "page" : undefined}
        >
          Tražim prevoz
        </Link>
        <Link
          href="/registracija"
          className={tab(!client)}
          aria-current={client ? undefined : "page"}
        >
          Imam kombi / firmu
        </Link>
      </nav>
      {client ? (
        <ClientSignUpForm email={typeof email === "string" ? email.slice(0, 200) : ""} />
      ) : (
        <SignUpForm cities={(await getCatalog()).cities} />
      )}
    </div>
  );
}
