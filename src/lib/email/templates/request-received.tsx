import { EmailButton, EmailLayout, EmailSmall, EmailText } from "./email-layout";

export function RequestReceivedEmail(props: {
  name: string;
  serviceName: string;
  cityName: string;
  dateText: string;
  estimateText: string | null;
  trackUrl: string;
  /** Link za nalog klijenta (registracija sa ovim emailom); null kad nalog već postoji. */
  accountUrl?: string | null;
  appUrl: string;
}) {
  return (
    <EmailLayout preview="Vaš upit je poslat – Kombiko" appUrl={props.appUrl}>
      <EmailText>Zdravo {props.name},</EmailText>
      <EmailText>
        primili smo Vaš upit: <strong>{props.serviceName}</strong>, {props.cityName},{" "}
        {props.dateText}. Šaljemo ga firmama koje rade u Vašem gradu, a ponude stižu na ovaj email.
      </EmailText>
      {props.estimateText ? (
        <EmailText>Okvirna cena: {props.estimateText}. Tačnu cenu daje firma u ponudi.</EmailText>
      ) : null}
      <EmailButton href={props.trackUrl}>Prati upit i ponude</EmailButton>
      {props.accountUrl ? (
        <EmailText>
          Želite sve prevoze na jednom mestu?{" "}
          <a href={props.accountUrl}>Napravite nalog sa ovom email adresom</a> – videćete ovaj i sve
          buduće upite, statuse prevoza i ocene.
        </EmailText>
      ) : null}
      <EmailSmall>
        Sačuvajte ovaj email – link je Vaš lični pristup upitu, bez lozinke. Ne prosleđujte ga
        drugima.
      </EmailSmall>
    </EmailLayout>
  );
}
