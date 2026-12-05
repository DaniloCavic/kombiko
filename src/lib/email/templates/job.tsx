import { EmailButton, EmailLayout, EmailSmall, EmailText } from "./email-layout";

/** F7: firma je otkazala posao – klijent dobija razlog i može da se usprotivi (A4). */
export function JobCancelledClientEmail(p: {
  appUrl: string;
  name: string;
  companyName: string;
  dateText: string;
  reasonText: string;
  clientReason: boolean;
  objectionUrl: string | null;
  note: string | null;
}) {
  return (
    <EmailLayout preview={`${p.companyName} je otkazala prevoz`} appUrl={p.appUrl}>
      <EmailText>Zdravo {p.name},</EmailText>
      <EmailText>
        Firma <strong>{p.companyName}</strong> je otkazala prevoz zakazan za {p.dateText}. Razlog
        koji je firma navela: <strong>{p.reasonText}</strong>
        {p.note ? ` – „${p.note}“` : ""}.
      </EmailText>
      {p.clientReason ? (
        <EmailText>
          Ako to nije tačno, pošaljite prigovor u roku od 7 dana. Proverićemo obe strane; ako je
          prigovor opravdan, slučaj se briše. Posle dva ovakva slučaja broj telefona privremeno ne
          može da šalje upite.
        </EmailText>
      ) : (
        <EmailText>
          Ako Vam prevoz i dalje treba, pošaljite novi upit – stiže do više firmi.
        </EmailText>
      )}
      <EmailButton href={p.objectionUrl ?? `${p.appUrl}/zatrazi-ponudu`}>
        {p.objectionUrl ? "Pošalji prigovor" : "Pošalji novi upit"}
      </EmailButton>
      <EmailSmall>Kombiko povezuje klijente i prevoznike; prevoz obavlja firma.</EmailSmall>
    </EmailLayout>
  );
}
