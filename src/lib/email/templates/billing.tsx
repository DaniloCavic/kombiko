import { EmailButton, EmailLayout, EmailSmall, EmailText } from "./email-layout";

type Base = { appUrl: string };

/** F13: firma je izdala predračun – podaci za uplatu i link. */
export function ProformaIssuedEmail(
  p: Base & { number: string; amountText: string; reference: string; url: string },
) {
  return (
    <EmailLayout preview={`Predračun ${p.number} – ${p.amountText}`} appUrl={p.appUrl}>
      <EmailText>
        Izdat je predračun <strong>{p.number}</strong> na <strong>{p.amountText}</strong>.
      </EmailText>
      <EmailText>
        Uplatite skeniranjem QR koda iz PDF-a u aplikaciji banke ili nalogom za uplatu, uz poziv na
        broj <strong>97 {p.reference}</strong>. Paket produžavamo čim uplata stigne.
      </EmailText>
      <EmailButton href={p.url}>Otvori predračun</EmailButton>
    </EmailLayout>
  );
}

/** A3: uplata je potvrđena – paket je produžen. */
export function PaymentConfirmedEmail(
  p: Base & {
    planName: string;
    periodEndText: string;
    amountText: string;
    url: string;
    /** Doplata za dodatne kombije (broj kombija) ili null za redovan paket. */
    topUpVehicles?: number | null;
  },
) {
  if (p.topUpVehicles) {
    return (
      <EmailLayout preview="Doplata je stigla – možete da uključite kombi" appUrl={p.appUrl}>
        <EmailText>
          Hvala, doplata od <strong>{p.amountText}</strong> je stigla. Plaćeno je još{" "}
          <strong>
            {p.topUpVehicles} {p.topUpVehicles === 1 ? "mesto za kombi" : "mesta za kombije"}
          </strong>{" "}
          do {p.periodEndText}
        </EmailText>
        <EmailText>
          Uključite kombi na stranici Vozila (Aktivno). Od sledećeg perioda plaćate sve kombije
          zajedno, jednim predračunom.
        </EmailText>
        <EmailButton href={`${p.appUrl}/panel/vozila`}>Otvori vozila</EmailButton>
      </EmailLayout>
    );
  }
  return (
    <EmailLayout preview={`Uplata je stigla – paket važi do ${p.periodEndText}`} appUrl={p.appUrl}>
      <EmailText>
        Hvala, uplata od <strong>{p.amountText}</strong> je stigla. Paket{" "}
        <strong>{p.planName}</strong> važi do <strong>{p.periodEndText}</strong>
      </EmailText>
      <EmailText>Račun možete preuzeti na stranici Paket.</EmailText>
      <EmailButton href={p.url}>Otvori paket</EmailButton>
    </EmailLayout>
  );
}

/** Podsetnik 7, 3 i 1 dan pre isteka probnog ili plaćenog perioda. */
export function SubscriptionExpiringEmail(
  p: Base & { isTrial: boolean; daysText: string; endsText: string; url: string },
) {
  return (
    <EmailLayout
      preview={`${p.isTrial ? "Probni period" : "Paket"} ističe za ${p.daysText}`}
      appUrl={p.appUrl}
    >
      <EmailText>
        {p.isTrial ? "Probni period" : "Vaš paket"} ističe za <strong>{p.daysText}</strong> (
        {p.endsText}).
      </EmailText>
      <EmailText>
        Izaberite paket i period i izdajte predračun – plaća se po kombiju: Osnovni 600 din, Pro
        1.600 din mesečno.
      </EmailText>
      <EmailButton href={p.url}>{p.isTrial ? "Izaberi paket" : "Produži paket"}</EmailButton>
    </EmailLayout>
  );
}

/** Period je istekao – počinje mirovanje (GRACE). */
export function SubscriptionGraceEmail(p: Base & { graceEndsText: string; url: string }) {
  return (
    <EmailLayout preview="Paket je istekao – produžite ga" appUrl={p.appUrl}>
      <EmailText>
        Vaš paket je istekao. Do <strong>{p.graceEndsText}</strong> profil se i dalje vidi i stižu
        vam upiti; posle toga profil se skriva dok se paket ne produži.
      </EmailText>
      <EmailButton href={p.url}>Produži paket</EmailButton>
    </EmailLayout>
  );
}

/** Mirovanje je prošlo – firma je sakrivena. */
export function SubscriptionExpiredEmail(p: Base & { url: string }) {
  return (
    <EmailLayout preview="Profil je sakriven – paket nije produžen" appUrl={p.appUrl}>
      <EmailText>
        Paket nije produžen, pa se vaš profil više ne vidi u pretrazi i ne stižu vam novi upiti.
        Poslovi, klijenti i ostali podaci su sačuvani.
      </EmailText>
      <EmailText>Čim uplata za novi predračun stigne, profil je ponovo vidljiv.</EmailText>
      <EmailButton href={p.url}>Produži paket</EmailButton>
    </EmailLayout>
  );
}

/** A3: admin je produžio paket (poklon ili ručno). */
export function SubscriptionExtendedEmail(
  p: Base & { daysText: string; endsText: string; note: string; url: string },
) {
  return (
    <EmailLayout preview={`Paket je produžen za ${p.daysText}`} appUrl={p.appUrl}>
      <EmailText>
        Produžili smo vaš paket za <strong>{p.daysText}</strong>. Važi do{" "}
        <strong>{p.endsText}</strong>
      </EmailText>
      {p.note ? <EmailText>{p.note}</EmailText> : null}
      <EmailButton href={p.url}>Otvori paket</EmailButton>
    </EmailLayout>
  );
}

/** F10: dokument vozila ističe za 30, 7 ili 1 dan. */
export function VehicleDocExpiringEmail(
  p: Base & {
    vehicleName: string;
    docLabel: string;
    dateText: string;
    daysText: string;
    url: string;
  },
) {
  return (
    <EmailLayout
      preview={`${p.docLabel} za ${p.vehicleName} ističe za ${p.daysText}`}
      appUrl={p.appUrl}
    >
      <EmailText>
        {p.docLabel} za vozilo <strong>{p.vehicleName}</strong> ističe <strong>{p.dateText}</strong>{" "}
        (za {p.daysText}).
      </EmailText>
      <EmailText>
        Kad ga obnovite, upišite novi datum u panelu da bi podsetnici išli dalje.
      </EmailText>
      <EmailButton href={p.url}>Otvori vozila</EmailButton>
    </EmailLayout>
  );
}

/** „Posao sutra“ – firmi dan ranije, spisak sutrašnjih poslova. */
export function JobsTomorrowEmail(
  p: Base & { dateText: string; jobs: { time: string; title: string }[]; url: string },
) {
  return (
    <EmailLayout
      preview={`Sutra (${p.dateText}): ${p.jobs.length} ${p.jobs.length === 1 ? "posao" : "posla"}`}
      appUrl={p.appUrl}
    >
      <EmailText>Poslovi za sutra, {p.dateText}:</EmailText>
      <EmailText>
        {p.jobs.map((j, i) => (
          <span key={i}>
            <strong>{j.time}</strong> – {j.title}
            <br />
          </span>
        ))}
      </EmailText>
      <EmailButton href={p.url}>Otvori plan dana</EmailButton>
      <EmailSmall>Dnevni plan možete preuzeti i kao PDF za vozače.</EmailSmall>
    </EmailLayout>
  );
}
