import { CircleCheck, TriangleAlert } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getCurrentUser } from "@/lib/permissions";

export const metadata: Metadata = { title: "Potvrda emaila" };

/** Ovde Better Auth vraća korisnika posle klika na link za potvrdu (uspeh ili ?error=…). */
export default async function VerifyEmailPage({ searchParams }: PageProps<"/potvrda-emaila">) {
  const { error } = await searchParams;

  if (error) {
    const expired = error === "TOKEN_EXPIRED";
    return (
      <Card>
        <CardHeader>
          <TriangleAlert className="text-destructive size-8" aria-hidden />
          <CardTitle className="text-xl">
            {expired ? "Link je istekao" : "Link nije ispravan"}
          </CardTitle>
          <CardDescription>
            Prijavite se emailom i lozinkom – automatski ćemo vam poslati novi link za potvrdu.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild className="w-full">
            <Link href="/prijava">Na prijavu</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  const user = await getCurrentUser();
  const target = user?.role === "ADMIN" ? "/admin" : "/panel";

  return (
    <Card>
      <CardHeader>
        <CircleCheck className="text-brand-accent size-8" aria-hidden />
        <CardTitle className="text-xl">Email je potvrđen</CardTitle>
        <CardDescription>
          {user ? "Vaš nalog je aktivan." : "Vaš nalog je aktivan. Prijavite se da nastavite."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Button asChild className="w-full">
          <Link href={user ? target : "/prijava"}>{user ? "Nastavi na panel" : "Prijava"}</Link>
        </Button>
      </CardContent>
    </Card>
  );
}
