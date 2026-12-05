import type { Metadata } from "next";
import Link from "next/link";

import { InfoPage, InfoSection } from "@/components/info/info-page";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Kako radi",
  description:
    "Kako Kombiko radi: pronađite kombi firmu u blizini, pošaljite upit jednoj, izabranim ili svim firmama i izaberite najbolju ponudu.",
  alternates: { canonical: "/kako-radi" },
};

export default function HowItWorksPage() {
  return (
    <InfoPage
      title="Kako radi Kombiko"
      intro="Kombiko je spisak kombi firmi u Srbiji na jednom mestu. Uporedite firme, pošaljite jedan upit i izaberite ponudu koja Vam odgovara. Bez registracije i bez obaveza."
    >
      <InfoSection title="Za klijente">
        <ol>
          <li>
            <b>Pronađite firme.</b> Na početnoj upišite mesto, a ispod vidite sve firme koje rade u
            Vašem kraju, sa ocenama, cenom „od“ i udaljenošću. Filterima birate tip kombija, rampu,
            nosivost i ostalo. Na mapi vidite gde je koja firma.
          </li>
          <li>
            <b>Pošaljite upit.</b> Opišite šta se prevozi, adrese, sprat i lift, i dodajte slike.
            Odmah vidite okvirnu cenu. Upit šaljete jednoj firmi, firmama koje ste izabrali („Dodaj
            u upit“) ili svim firmama u blizini.
          </li>
          <li>
            <b>Dobijte ponude.</b> Ponude stižu na Vaš email. Na stranici upita ih upoređujete po
            ceni, oceni i pouzdanosti firme.
          </li>
          <li>
            <b>Prihvatite ponudu.</b> Kad prihvatite, firma dobija Vaš telefon i adresu, a Vi njen
            telefon. Dogovor oko detalja je direktno sa firmom.
          </li>
          <li>
            <b>Ocenite posao.</b> Posle prevoza dobijate link za ocenu. Ocene su javne i pomažu
            drugima da izaberu dobru firmu.
          </li>
        </ol>
      </InfoSection>

      <InfoSection title="Prazne ture – jeftiniji prevoz">
        <p>
          Kombiji koji se vraćaju prazni (npr. Novi Sad → Beograd) objavljuju{" "}
          <Link href="/prazne-ture">prazne ture</Link>. Ako Vaš prevoz ide istom relacijom, plaćate
          cenu ture, koja je obično niža. Forma upita sama predloži turu kad se relacija i datum
          poklapaju.
        </p>
      </InfoSection>

      <InfoSection title="Vaši podaci">
        <p>
          Telefon i tačnu adresu vide samo firme kojima šaljete upit. Javno se ne prikazuje ništa od
          Vaših podataka. Više u <Link href="/privatnost">politici privatnosti</Link>.
        </p>
      </InfoSection>

      <InfoSection title="Česta pitanja">
        <p>
          <b>Da li se plaća?</b> Ne. Za klijente je Kombiko besplatan. Prevoz plaćate firmi, po
          dogovoru.
        </p>
        <p>
          <b>Da li moram da prihvatim ponudu?</b> Ne. Upit Vas ni na šta ne obavezuje i možete da ga
          otkažete.
        </p>
        <p>
          <b>Šta ako firma ne dođe?</b> Na stranici upita prijavite „Firma nije došla“. To se vidi u
          pouzdanosti firme.
        </p>
        <p>
          <b>Ko je prevoznik?</b> Kombiko nije prevoznik. Posao i odgovornost za prevoz su između
          Vas i firme.
        </p>
      </InfoSection>

      <Button asChild size="lg" className="w-fit">
        <Link href="/zatrazi-ponudu">Zatraži ponudu</Link>
      </Button>
    </InfoPage>
  );
}
