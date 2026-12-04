import type { Metadata } from "next";
import Link from "next/link";

import { InfoPage, InfoSection } from "@/components/info/info-page";
import { PROHIBITED_ITEMS } from "@/lib/items";

export const metadata: Metadata = {
  title: "Uslovi korišćenja",
  alternates: { canonical: "/uslovi" },
};

export default function TermsPage() {
  return (
    <InfoPage title="Uslovi korišćenja" updated="05.12.2026.">
      <InfoSection title="1. Šta je Kombiko">
        <p>
          Kombiko je internet platforma koja povezuje klijente kojima treba prevoz kombijem
          (selidbe, nameštaj, roba, bela tehnika) i firme koje taj prevoz obavljaju. Kombiko nije
          prevoznik, ne obavlja prevoz i nije strana u ugovoru o prevozu. Ugovor o prevozu, cena,
          način plaćanja i odgovornost za stvari su isključivo između klijenta i firme.
        </p>
      </InfoSection>

      <InfoSection title="2. Klijenti">
        <ul>
          <li>
            Upit se šalje bez naloga. Klijent je dužan da upiše tačne podatke: adrese, sprat, lift,
            prilaz i šta se prevozi.
          </li>
          <li>
            Upit ne obavezuje klijenta da prihvati ponudu. Prihvatanjem ponude klijent se dogovara
            direktno sa firmom.
          </li>
          <li>
            Klijent je dužan da bude na adresi u dogovoreno vreme ili da otkaže na vreme. Broj
            telefona sa kog je dva puta prijavljeno „klijent nije bio na adresi“ u 12 meseci
            privremeno ne može da šalje upite; prijava se može osporiti preko linka iz emaila.
          </li>
          <li>Isti broj telefona može poslati najviše 3 upita dnevno.</li>
        </ul>
      </InfoSection>

      <InfoSection title="3. Firme">
        <ul>
          <li>
            Firma odgovara za tačnost podataka na profilu: naziv, PIB, vozila, tablice, cene i
            slike.
          </li>
          <li>
            Firma obavlja prevoz u skladu sa propisima i sama odgovara za vozila, vozače, dozvole i
            osiguranje.
          </li>
          <li>
            Ponuda firme važi do datuma navedenog u ponudi. Prihvaćena ponuda postaje dogovor između
            firme i klijenta.
          </li>
          <li>Kombi se na platformi prijavljuje jednom; iste tablice ne mogu biti u dve firme.</li>
          <li>
            Kombiko može da odbije, sakrije ili blokira profil koji krši ove uslove ili dobija
            ozbiljne pritužbe.
          </li>
        </ul>
      </InfoSection>

      <InfoSection title="4. Probni period i pretplata">
        <ul>
          <li>
            Nova firma dobija probni period (trenutno 30 dana) sa svim funkcijama, jednom po PIB-u i
            broju telefona.
          </li>
          <li>
            Posle probnog perioda firma bira paket i plaća po broju aktivnih kombija, unapred, po
            predračunu. Cene su na stranici <Link href="/cene">Paketi i cene</Link>.
          </li>
          <li>
            Ako uplata ne stigne do isteka, firma ima još 7 dana. Posle toga profil se ne vidi u
            pretrazi i ne prima nove upite; pristup podacima i završavanje zakazanih poslova ostaju.
          </li>
          <li>
            Uplaćeni iznos se ne vraća za neiskorišćeni deo perioda, osim ako Kombiko prekine rad
            usluge.
          </li>
        </ul>
      </InfoSection>

      <InfoSection title="5. Ocene i prijave">
        <ul>
          <li>
            Ocenu može ostaviti samo klijent čiji je posao završen preko Kombika, preko linka iz
            emaila.
          </li>
          <li>
            Ocena mora biti istinita i bez uvreda i ličnih podataka. Firma ima pravo na jedan javni
            odgovor.
          </li>
          <li>
            Firma može tražiti uklanjanje ocene uz dokaze. Dok se spor rešava, ocena ima oznaku
            „Osporeno“. Odluku donosi Kombiko i obaveštava obe strane.
          </li>
          <li>
            Prijave „firma nije došla“ i „klijent nije bio na adresi“ prikazuju se u pouzdanosti,
            bez imena klijenta.
          </li>
        </ul>
      </InfoSection>

      <InfoSection title="6. Šta se ne prevozi preko Kombika">
        <p>
          Zabranjeno je slati upite i prevoziti: {PROHIBITED_ITEMS}. Opasan teret se prevozi samo u
          skladu sa propisima o prevozu opasnih materija (ADR), i to nije usluga Kombika.
        </p>
      </InfoSection>

      <InfoSection title="7. Odgovornost">
        <p>
          Kombiko se trudi da platforma radi bez prekida, ali ne garantuje da će uvek biti dostupna.
          Kombiko ne odgovara za štetu, kašnjenje, gubitak ili oštećenje stvari nastalo tokom
          prevoza, niti za cenu i kvalitet usluge firme. Sporove oko prevoza rešavaju klijent i
          firma; Kombiko može pomoći prikazom podataka iz upita i ponude.
        </p>
      </InfoSection>

      <InfoSection title="8. Lični podaci">
        <p>
          Obrada podataka opisana je u <Link href="/privatnost">politici privatnosti</Link>.
        </p>
      </InfoSection>

      <InfoSection title="9. Izmene i kontakt">
        <p>
          Kombiko može da menja ove uslove; nova verzija važi od objave na ovoj stranici, a firme se
          o bitnim izmenama obaveštavaju emailom. Pitanja šaljite preko stranice{" "}
          <Link href="/kontakt">Kontakt</Link>. Na odnose se primenjuje pravo Republike Srbije.
        </p>
      </InfoSection>
    </InfoPage>
  );
}
