import { EmailButton, EmailLayout, EmailSmall, EmailText } from "./email-layout";

type Base = { appUrl: string };

export function NewRequestCompanyEmail(
  p: Base & {
    serviceName: string;
    route: string;
    dateText: string;
    estimateText: string | null;
    url: string;
  },
) {
  return (
    <EmailLayout preview={`Novi upit: ${p.serviceName}, ${p.dateText}`} appUrl={p.appUrl}>
      <EmailText>Imate novi upit na Kombiku:</EmailText>
      <EmailText>
        <strong>{p.serviceName}</strong>
        <br />
        {p.route}
        <br />
        {p.dateText}
        {p.estimateText ? (
          <>
            <br />
            Okvirna cena za klijenta: {p.estimateText}
          </>
        ) : null}
      </EmailText>
      <EmailButton href={p.url}>Otvori upit i pošalji ponudu</EmailButton>
      <EmailSmall>
        Adrese, slike i telefon klijenta vidite u panelu. Brz odgovor znači bolje mesto u listi.
      </EmailSmall>
    </EmailLayout>
  );
}

export function NewOfferClientEmail(
  p: Base & { name: string; companyName: string; amountText: string; url: string },
) {
  return (
    <EmailLayout preview={`Nova ponuda: ${p.companyName} – ${p.amountText}`} appUrl={p.appUrl}>
      <EmailText>Zdravo {p.name},</EmailText>
      <EmailText>
        firma <strong>{p.companyName}</strong> Vam je poslala ponudu:{" "}
        <strong>{p.amountText}</strong>.
      </EmailText>
      <EmailButton href={p.url}>Pogledaj i uporedi ponude</EmailButton>
      <EmailSmall>Na stranici upita vidite sve ponude, ocene firmi i njihove telefone.</EmailSmall>
    </EmailLayout>
  );
}

export function OfferAcceptedCompanyEmail(
  p: Base & {
    customerName: string;
    customerPhone: string;
    dateText: string;
    amountText: string;
    url: string;
  },
) {
  return (
    <EmailLayout preview="Posao je Vaš – klijent je prihvatio ponudu" appUrl={p.appUrl}>
      <EmailText>Odlično – klijent je prihvatio Vašu ponudu ({p.amountText}).</EmailText>
      <EmailText>
        {p.customerName}, <strong>{p.customerPhone}</strong>
        <br />
        {p.dateText}
      </EmailText>
      <EmailText>Pozovite klijenta i potvrdite termin i detalje.</EmailText>
      <EmailButton href={p.url}>Otvori upit</EmailButton>
    </EmailLayout>
  );
}

export function OfferAcceptedClientEmail(
  p: Base & {
    name: string;
    companyName: string;
    companyPhone: string;
    dateText: string;
    amountText: string;
    url: string;
  },
) {
  return (
    <EmailLayout preview={`Prihvatili ste ponudu: ${p.companyName}`} appUrl={p.appUrl}>
      <EmailText>Zdravo {p.name},</EmailText>
      <EmailText>
        prihvatili ste ponudu firme <strong>{p.companyName}</strong> ({p.amountText}).
      </EmailText>
      <EmailText>
        Termin: {p.dateText}
        <br />
        Telefon firme: <strong>{p.companyPhone}</strong>
      </EmailText>
      <EmailText>Firma će Vas pozvati da potvrdi termin. Možete i Vi da je pozovete.</EmailText>
      <EmailButton href={p.url}>Pogledaj upit</EmailButton>
      <EmailSmall>
        Posle prevoza dobićete link da ocenite firmu. Ako firma ne dođe, javite nam preko stranice
        upita.
      </EmailSmall>
    </EmailLayout>
  );
}

export function RequestCancelledCompanyEmail(p: Base & { serviceName: string; dateText: string }) {
  return (
    <EmailLayout preview="Klijent je otkazao upit" appUrl={p.appUrl}>
      <EmailText>
        Klijent je otkazao upit „{p.serviceName}“ ({p.dateText}). Ne morate ništa da radite.
      </EmailText>
    </EmailLayout>
  );
}

export function NoMatchAdminEmail(p: Base & { serviceName: string; route: string; url: string }) {
  return (
    <EmailLayout preview="Upit bez firmi u blizini" appUrl={p.appUrl}>
      <EmailText>
        Stigao je upit za koji nijedna firma ne odgovara: <strong>{p.serviceName}</strong>,{" "}
        {p.route}.
      </EmailText>
      <EmailText>
        Klijent je obavešten da tražimo prevoznika. Pogledajte da li neko može da preuzme.
      </EmailText>
      <EmailButton href={p.url}>Pogledaj upit</EmailButton>
    </EmailLayout>
  );
}

/** Sprint 8: klijent dobija samo ovaj email tokom posla – ostali koraci se vide na stranici. */
export function DriverDepartedClientEmail(
  p: Base & {
    name: string;
    companyName: string;
    driverText: string | null;
    url: string;
  },
) {
  return (
    <EmailLayout preview={`Vozač firme ${p.companyName} je krenuo ka Vama`} appUrl={p.appUrl}>
      <EmailText>Zdravo {p.name},</EmailText>
      <EmailText>
        vozač firme <strong>{p.companyName}</strong> je upravo krenuo ka adresi preuzimanja.
        {p.driverText ? (
          <>
            <br />
            {p.driverText}
          </>
        ) : null}
      </EmailText>
      <EmailButton href={p.url}>Prati prevoz</EmailButton>
      <EmailSmall>
        Na stranici upita vidite kada vozač stigne, kada je utovareno i kada je prevoz završen.
      </EmailSmall>
    </EmailLayout>
  );
}
