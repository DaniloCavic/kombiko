import type { Metadata } from "next";
import Link from "next/link";

import { InfoPage, InfoSection } from "@/components/info/info-page";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Za prevoznike",
  description:
    "Kombiko za kombi firme: novi klijenti, upiti sa slikama i adresama, kalendar, vozači, troškovi i prazne ture. Prvih 30 dana besplatno.",
  alternates: { canonical: "/za-prevoznike" },
};

export default function ForCarriersPage() {
  return (
    <InfoPage
      title="Kombiko za prevoznike"
      intro="Više poslova i manje papira. Klijenti vas nalaze u pretrazi, a ceo posao vodite sa telefona u kombiju."
    >
      <InfoSection title="Novi klijenti">
        <ul>
          <li>
            Vaša firma je u pretrazi za ceo krug u kom radite (od adrese baze, do 300 km ili cela
            Srbija).
          </li>
          <li>Upiti stižu sa adresama, spratom, liftom, prilazom kombijem i slikama stvari.</li>
          <li>Odmah vidite okvirnu cenu po vašem cenovniku i šaljete ponudu za minut.</li>
          <li>Prazne ture: vraćate se prazni? Objavite turu i nađite posao za povratak.</li>
          <li>Ocene i pouzdanost grade vaše ime; na svaku ocenu imate javni odgovor.</li>
        </ul>
      </InfoSection>

      <InfoSection title="Alat za vođenje posla">
        <ul>
          <li>Kalendar po danu i nedelji, poslovi iz Kombika i oni dogovoreni telefonom.</li>
          <li>Nalozi za vozače: vozač vidi samo svoje poslove, adrese i kontakt klijenta.</li>
          <li>Tovarni list i dnevni plan u PDF-u.</li>
          <li>Troškovi (gorivo, servis, plate) i podsetnici za registraciju i osiguranje.</li>
          <li>Kontrolna tabla: koliko ste naplatili, potrošili i koliko gotovine je kod vozača.</li>
        </ul>
      </InfoSection>

      <InfoSection title="Cena">
        <p>
          Plaća se po kombiju, mesečno. Prvih 30 dana je besplatno, sa svim Pro funkcijama i bez
          kartice. Pogledajte <Link href="/cene">pakete i cene</Link>.
        </p>
      </InfoSection>

      <Button asChild size="lg" className="w-fit">
        <Link href="/registracija">Registruj firmu besplatno</Link>
      </Button>
    </InfoPage>
  );
}
