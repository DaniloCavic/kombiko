import type { Metadata } from "next";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { requireActiveCompany } from "@/lib/permissions";
import { takeOverDriverMode } from "@/server/actions/driver-mode";

export const metadata: Metadata = { title: "Vozački ekran" };

/** Vlasnik koji vozi: vozački ekran je već otvoren na drugom uređaju (samo jedan u isto vreme). */
export default async function DriverModeBusyPage({
  searchParams,
}: PageProps<"/panel/vozacki-ekran">) {
  await requireActiveCompany("/panel/vozacki-ekran");
  const taken = (await searchParams).preuzeto === "1";
  return (
    <div className="grid max-w-xl gap-4">
      <h1 className="text-2xl font-semibold">Vozački ekran je otvoren na drugom uređaju</h1>
      <p>
        {taken
          ? "Vozački ekran je upravo otvoren na drugom uređaju, pa je ovde zatvoren."
          : "Vozački ekran može biti otvoren samo na jednom uređaju u isto vreme, a sada je otvoren na drugom."}{" "}
        Panel firme možete da koristite i ovde.
      </p>
      <p className="text-muted-foreground text-sm">
        Ako vozite sa ovog telefona (npr. drugi se ispraznio), prebacite vozački ekran ovde. Na
        drugom uređaju će se zatvoriti i tamo ćete videti obaveštenje.
      </p>
      <div className="flex flex-wrap gap-2">
        <form action={takeOverDriverMode}>
          <Button type="submit">Prebaci vozački ekran ovde</Button>
        </form>
        <Button asChild variant="outline">
          <Link href="/panel">Nazad u panel</Link>
        </Button>
      </div>
    </div>
  );
}
