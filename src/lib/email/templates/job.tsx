import { EmailButton, EmailLayout, EmailSmall, EmailText } from "./email-layout";

/** F7: firma je otkazala posao – klijent dobija razlog i može da se usprotivi (A4). */
export function JobCancelledClientEmail(p: {
  appUrl: string;
  name: string;
  companyName: string;
  dateText: string;
  reasonText: string;
  clientReason: boolean;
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
          Ako to nije tačno, javite nam se u roku od 7 dana. Proverićemo obe strane pre nego što se
          slučaj računa u ocenu pouzdanosti.
        </EmailText>
      ) : (
        <EmailText>
          Ako vam prevoz i dalje treba, pošaljite novi upit – stiže do više firmi.
        </EmailText>
      )}
      <EmailButton href={`${p.appUrl}/${p.clientReason ? "kontakt" : "zatrazi-ponudu"}`}>
        {p.clientReason ? "Javite nam se" : "Pošalji novi upit"}
      </EmailButton>
      <EmailSmall>Kombiko povezuje klijente i prevoznike; prevoz obavlja firma.</EmailSmall>
    </EmailLayout>
  );
}
