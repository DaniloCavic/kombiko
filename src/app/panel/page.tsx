import { Building2 } from "lucide-react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getActiveCompany, requireUser } from "@/lib/permissions";

export const metadata: Metadata = { title: "Panel" };

// Sprint 0: prazan panel. Kontrolna tabla (F11) stiže u Sprintu 5, onboarding u Sprintu 1.
export default async function PanelHomePage() {
  const user = await requireUser({ returnTo: "/panel" });
  const { active } = await getActiveCompany(user);
  // Admin bez firme nema šta da radi u panelu firme.
  if (!active && user.role === "ADMIN") redirect("/admin");
  const firstName = user.name.split(" ")[0];

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-2xl font-semibold">Zdravo, {firstName}</h1>
        <p className="text-muted-foreground">
          {active ? active.companyName : "Dobro došli u Kombiko panel."}
        </p>
      </div>

      {active ? (
        <Card>
          <CardHeader>
            <CardTitle>Kontrolna tabla</CardTitle>
            <CardDescription>
              Ovde će biti pregled meseca: prihod, troškovi, poslovi, ponude i podsetnici.
            </CardDescription>
          </CardHeader>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <Building2 className="text-brand-accent size-8" aria-hidden />
            <CardTitle>Vaš nalog je spreman</CardTitle>
            <CardDescription>
              Uskoro ćete ovde uneti podatke o firmi, vozila i cenovnik, i početi da primate upite.
            </CardDescription>
          </CardHeader>
        </Card>
      )}
    </div>
  );
}
