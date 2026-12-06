import { EmailButton, EmailLayout, EmailSmall, EmailText } from "./email-layout";

type Base = { appUrl: string };

/** K7: posle završenog posla klijent dobija link za ocenu. */
export function ReviewRequestEmail(p: Base & { name: string; companyName: string; url: string }) {
  return (
    <EmailLayout preview={`Kako je prošlo sa firmom ${p.companyName}?`} appUrl={p.appUrl}>
      <EmailText>Zdravo {p.name},</EmailText>
      <EmailText>
        Firma <strong>{p.companyName}</strong> je označila da je prevoz završen. Kako je prošlo?
        Vaša ocena pomaže drugima da izaberu dobrog prevoznika – traje manje od minuta.
      </EmailText>
      <EmailText>
        Ako je nešto oštećeno ili izgubljeno, to možete prijaviti u istoj formi. Ocenu možete
        ostaviti u roku od 30 dana.
      </EmailText>
      <EmailButton href={p.url}>Ocenite prevoz</EmailButton>
      <EmailSmall>
        Ocenu mogu da ostave samo klijenti koji su stvarno imali prevoz preko Kombika.
      </EmailSmall>
    </EmailLayout>
  );
}

export function NewReviewCompanyEmail(p: Base & { rating: number; damage: boolean; url: string }) {
  return (
    <EmailLayout preview={`Nova ocena: ${p.rating}/5`} appUrl={p.appUrl}>
      <EmailText>
        Klijent je ocenio Vaš prevoz:{" "}
        <strong>
          {"★".repeat(p.rating)}
          {"☆".repeat(5 - p.rating)}
        </strong>
      </EmailText>
      {p.damage ? (
        <EmailText>
          Uz ocenu je <strong>prijavljeno oštećenje</strong>. Odgovorite javno ili, ako prijava nije
          tačna, zatražite proveru.
        </EmailText>
      ) : (
        <EmailText>
          Možete da odgovorite javno – odgovor se vidi ispod ocene na Vašem profilu.
        </EmailText>
      )}
      <EmailButton href={p.url}>Pogledaj ocenu</EmailButton>
    </EmailLayout>
  );
}

export function IncidentReportedCompanyEmail(
  p: Base & { kindText: string; dateText: string; url: string },
) {
  return (
    <EmailLayout preview={`Klijent je prijavio: ${p.kindText}`} appUrl={p.appUrl}>
      <EmailText>
        Klijent je za prevoz zakazan {p.dateText} prijavio: <strong>{p.kindText}</strong>.
      </EmailText>
      <EmailText>
        Prijava se vidi u pouzdanosti firme. Odgovorite javno ili, ako prijava nije tačna, zatražite
        proveru – dok traje, prijava nosi oznaku „Osporeno“.
      </EmailText>
      <EmailButton href={p.url}>Pogledaj prijavu</EmailButton>
    </EmailLayout>
  );
}

export function DisputeOpenedAdminEmail(p: Base & { who: string; what: string; url: string }) {
  return (
    <EmailLayout preview="Novi spor čeka odluku" appUrl={p.appUrl}>
      <EmailText>
        {p.who} traži proveru: {p.what}.
      </EmailText>
      <EmailButton href={p.url}>Otvori sporove</EmailButton>
    </EmailLayout>
  );
}

export function DisputeDecidedEmail(
  p: Base & { what: string; outcome: string; note: string | null },
) {
  return (
    <EmailLayout preview="Odluka o prijavi" appUrl={p.appUrl}>
      <EmailText>
        Proverili smo {p.what}. Odluka: <strong>{p.outcome}</strong>.
      </EmailText>
      {p.note ? <EmailText>Obrazloženje: {p.note}</EmailText> : null}
      <EmailSmall>Odluku je doneo tim Kombika na osnovu podataka i dokaza obe strane.</EmailSmall>
    </EmailLayout>
  );
}
