import { Check, X } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { InfoPage, InfoSection } from "@/components/info/info-page";
import { Button } from "@/components/ui/button";
import { db } from "@/lib/db";
import { formatRsd } from "@/lib/format";
import { type FeatureKey, PLAN_FEATURES } from "@/lib/plans";
import { getSetting } from "@/lib/settings";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Paketi i cene",
  description:
    "Cene Kombika za prevoznike: Osnovni i Pro paket, plaćanje po kombiju mesečno. Prvih 30 dana besplatno.",
  alternates: { canonical: "/cene" },
};

const ROWS: { label: string; feature?: FeatureKey }[] = [
  { label: "Profil u pretrazi, upiti i ponude" },
  { label: "Poslovi, kalendar, klijenti, vozači" },
  { label: "Vozila, troškovi i podsetnici" },
  { label: "Prazne ture" },
  { label: "Prednost pri slanju upita", feature: "priority_matching" },
  { label: "Oznaka „Preporučeno“ i više mesto u listi", feature: "featured_badge" },
  { label: "Statistika po kombiju i izvoz u Excel (CSV)", feature: "advanced_stats" },
  { label: "PDF ponude sa logom firme", feature: "pdf_offers" },
  { label: "Galerija do 30 slika (inače 10)", feature: "gallery_30" },
];

export default async function PricingPage() {
  const [plans, trialDays] = await Promise.all([
    db.plan.findMany({ where: { isActive: true }, orderBy: { pricePerVehicleRsd: "asc" } }),
    getSetting<number>("trialDays", 30),
  ]);
  return (
    <InfoPage
      title="Paketi i cene"
      intro={`Za klijente je Kombiko besplatan. Firme plaćaju po kombiju, mesečno. Prvih ${trialDays} dana je besplatno, sa svim Pro funkcijama.`}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {plans.map((p) => (
          <div
            key={p.code}
            className={`bg-card grid gap-3 rounded-xl border p-5 ${p.code === "PRO" ? "border-brand border-2" : ""}`}
          >
            <h2 className="text-xl font-semibold">{p.name}</h2>
            <p>
              <span className="text-3xl font-bold">{formatRsd(p.pricePerVehicleRsd)}</span>
              <span className="text-muted-foreground"> po kombiju mesečno</span>
            </p>
            <ul className="grid gap-1.5 text-sm" style={{ listStyle: "none", paddingLeft: 0 }}>
              {ROWS.map((r) => {
                const has = !r.feature || PLAN_FEATURES[p.code].includes(r.feature);
                return (
                  <li key={r.label} className={`flex gap-2 ${has ? "" : "text-muted-foreground"}`}>
                    {has ? (
                      <Check className="text-brand-accent size-4 shrink-0" aria-label="Uključeno" />
                    ) : (
                      <X className="size-4 shrink-0" aria-label="Nije uključeno" />
                    )}
                    {r.label}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>

      <InfoSection title="Kako se plaća">
        <ul>
          <li>
            Mesečna cena = broj aktivnih kombija × cena paketa. Kombi koji ne radi isključite i ne
            plaćate ga.
          </li>
          <li>
            Plaća se unapred za 1, 3, 6 ili 12 meseci, uplatom na račun po predračunu (sa IPS QR
            kodom). Posle uplate dobijate račun.
          </li>
          <li>Dodatni kombi usred perioda doplaćuje se samo za preostale dane.</li>
          <li>
            Kad paket istekne, imate još 7 dana da platite. Posle toga firma se ne vidi u pretrazi i
            ne dobija nove upite, ali podaci ostaju i zakazani poslovi se završavaju.
          </li>
          <li>Probni period se dobija jednom po PIB-u i broju telefona.</li>
        </ul>
      </InfoSection>

      <Button asChild size="lg" className="w-fit">
        <Link href="/registracija">Počni besplatno</Link>
      </Button>
    </InfoPage>
  );
}
