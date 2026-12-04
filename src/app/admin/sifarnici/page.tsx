import type { Metadata } from "next";
import Link from "next/link";

import { CityForm, ServiceForm, SettingsForm } from "@/components/admin/catalog-forms";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/permissions";
import { getSetting } from "@/lib/settings";

export const metadata: Metadata = { title: "Šifarnici", robots: { index: false } };

/** A5: gradovi, usluge i podešavanja. Podaci za uplatu su na stranici Pretplate. */
export default async function AdminCatalogPage() {
  await requireAdmin();
  const [cities, services, settings] = await Promise.all([
    db.city.findMany({ orderBy: [{ isPilot: "desc" }, { name: "asc" }] }),
    db.serviceType.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }),
    Promise.all([
      getSetting<number>("maxRecipientsPerRequest", 3),
      getSetting<number>("trialDays", 30),
      getSetting<number>("graceDays", 7),
      getSetting<number>("clientNoShowLimit", 2),
      getSetting<number>("stairsFactorNarrow", 1.25),
      getSetting<number>("stairsFactorSpiral", 1.5),
    ]),
  ]);
  const [
    maxRecipientsPerRequest,
    trialDays,
    graceDays,
    clientNoShowLimit,
    stairsFactorNarrow,
    stairsFactorSpiral,
  ] = settings;

  return (
    <div className="grid gap-6">
      <h1 className="text-2xl font-semibold">Šifarnici i podešavanja</h1>

      <section className="bg-card grid gap-3 rounded-xl border p-4">
        <h2 className="font-semibold">Podešavanja</h2>
        <SettingsForm
          initial={{
            maxRecipientsPerRequest,
            trialDays,
            graceDays,
            clientNoShowLimit,
            stairsFactorNarrow,
            stairsFactorSpiral,
          }}
        />
        <p className="text-muted-foreground text-sm">
          Podaci za uplatu (primalac, račun, PIB) su na stranici{" "}
          <Link href="/admin/pretplate" className="text-brand underline">
            Pretplate
          </Link>
          .
        </p>
      </section>

      <section className="bg-card rounded-xl border p-4">
        <h2 className="font-semibold">Gradovi</h2>
        <p className="text-muted-foreground mb-2 text-sm">
          Grad firme se određuje iz adrese baze (najbliži grad). „Pilot“ gradovi su prvi u
          spiskovima. Koordinate centra uzmite sa OpenStreetMap-a.
        </p>
        {cities.map((c) => (
          <CityForm
            key={c.id}
            id={c.id}
            slug={c.slug}
            initial={{
              name: c.name,
              lat: c.lat,
              lng: c.lng,
              radiusKm: c.radiusKm,
              isActive: c.isActive,
              isPilot: c.isPilot,
            }}
          />
        ))}
        <CityForm
          id={null}
          initial={{
            name: "",
            lat: "" as unknown as number,
            lng: "" as unknown as number,
            radiusKm: 10,
            isActive: true,
            isPilot: false,
          }}
        />
      </section>

      <section className="bg-card rounded-xl border p-4">
        <h2 className="font-semibold">Usluge</h2>
        {services.map((s) => (
          <ServiceForm
            key={s.id}
            id={s.id}
            initial={{ name: s.name, sortOrder: s.sortOrder, isActive: s.isActive }}
          />
        ))}
        <ServiceForm id={null} initial={{ name: "", sortOrder: 100, isActive: true }} />
      </section>
    </div>
  );
}
