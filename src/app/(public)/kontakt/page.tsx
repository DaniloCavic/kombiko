import type { Metadata } from "next";
import Link from "next/link";

import { ContactForm } from "@/components/info/contact-form";
import { InfoPage, InfoSection } from "@/components/info/info-page";

export const metadata: Metadata = {
  title: "Kontakt",
  description: "Pišite timu Kombika: pitanja klijenata, prevoznika i prijave problema.",
  alternates: { canonical: "/kontakt" },
};

export default function ContactPage() {
  return (
    <InfoPage
      title="Kontakt"
      intro="Imate pitanje, predlog ili problem? Pišite nam – odgovaramo na email."
    >
      <InfoSection title="Pre nego što pišete">
        <ul>
          <li>
            Za pitanja o konkretnom prevozu (cena, termin, adresa) javite se direktno firmi – njen
            telefon je na stranici Vašeg upita (link iz emaila).
          </li>
          <li>
            Oštećenje ili problem sa prevozom prijavite kroz formu za ocenu posle posla – tako
            imamo sve podatke o poslu na jednom mestu.
          </li>
          <li>
            Prevoznici: pogledajte <Link href="/za-prevoznike">Za prevoznike</Link> i{" "}
            <Link href="/cene">Cene</Link>.
          </li>
        </ul>
      </InfoSection>
      <InfoSection title="Pošaljite poruku">
        <div>
          <ContactForm />
        </div>
      </InfoSection>
    </InfoPage>
  );
}
