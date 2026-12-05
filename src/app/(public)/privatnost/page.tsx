import type { Metadata } from "next";
import Link from "next/link";

import { InfoPage, InfoSection } from "@/components/info/info-page";

export const metadata: Metadata = {
  title: "Politika privatnosti",
  alternates: { canonical: "/privatnost" },
};

export default function PrivacyPage() {
  return (
    <InfoPage
      title="Politika privatnosti"
      updated="05.12.2026."
      intro="Ukratko: Vaše podatke vide samo firme kojima šaljete upit, ne prodajemo ih i brišemo ih kad više nisu potrebni."
    >
      <InfoSection title="Koje podatke prikupljamo">
        <ul>
          <li>
            <b>Klijenti:</b> ime, telefon, email, adrese preuzimanja i dostave, opis stvari, slike
            koje sami pošaljete, ocene i prijave.
          </li>
          <li>
            <b>Firme:</b> podaci o firmi (naziv, PIB, MB, adresa baze, telefoni, email), nalozi
            vlasnika, dispečera i vozača, vozila i tablice, poslovi, troškovi i podaci o plaćanju
            paketa.
          </li>
          <li>
            <b>Tehnički podaci:</b> skraćeni zapis IP adrese (radi zaštite od zloupotrebe), kolačići
            za prijavu i izbor firme u panelu.
          </li>
        </ul>
      </InfoSection>

      <InfoSection title="Zašto ih koristimo">
        <ul>
          <li>Da bi upit stigao do firmi i da bi dobili ponude (izvršenje usluge koju tražite).</li>
          <li>Za emailove o upitu, ponudama, poslu i oceni.</li>
          <li>
            Za zaštitu od zloupotrebe (provera da niste robot, ograničenje broja upita, blokada
            broja posle ponovljenih nedolazaka).
          </li>
          <li>Za račune i predračune firmama (zakonska obaveza).</li>
        </ul>
      </InfoSection>

      <InfoSection title="Ko vidi Vaše podatke">
        <ul>
          <li>
            Telefon i tačne adrese iz upita vide samo firme kojima je upit poslat. Telefon firme
            vidite kad dobijete ponudu, na stranici svog upita.
          </li>
          <li>
            Slike iz upita i slike oštećenja su privatne i otvaraju se samo preko privremenih
            linkova.
          </li>
          <li>
            Javno se vide samo ocene (ime koje upišete uz ocenu) i pouzdanost firme, bez imena
            klijenta.
          </li>
          <li>
            Podatke čuvamo kod pružalaca usluga: hosting i baza (Railway), slanje emailova (Resend),
            zaštita od robota (Cloudflare), mape i adrese (OpenStreetMap, Photon). Ne prodajemo
            podatke i ne koristimo ih za reklame.
          </li>
        </ul>
      </InfoSection>

      <InfoSection title="Koliko dugo">
        <ul>
          <li>
            Upiti koji nisu postali posao anonimizuju se posle 12 meseci (brišu se ime, telefon,
            email i adrese).
          </li>
          <li>Podaci firme čuvaju se dok firma ima nalog, a posle isteka paketa još 12 meseci.</li>
          <li>Računi se čuvaju onoliko koliko zakon nalaže.</li>
        </ul>
      </InfoSection>

      <InfoSection title="Vaša prava">
        <p>
          Po Zakonu o zaštiti podataka o ličnosti imate pravo da tražite uvid, ispravku ili brisanje
          svojih podataka, kao i da uložite prigovor Povereniku za informacije od javnog značaja i
          zaštitu podataka o ličnosti. Zahtev pošaljite preko stranice{" "}
          <Link href="/kontakt">Kontakt</Link>; odgovaramo u roku od 30 dana.
        </p>
      </InfoSection>
    </InfoPage>
  );
}
