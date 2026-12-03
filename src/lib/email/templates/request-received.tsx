import { EmailButton, EmailLayout, EmailSmall, EmailText } from "./email-layout";

export function RequestReceivedEmail(props: {
  name: string;
  serviceName: string;
  cityName: string;
  dateText: string;
  estimateText: string | null;
  trackUrl: string;
  appUrl: string;
}) {
  return (
    <EmailLayout preview="Vaš upit je poslat – Kombiko" appUrl={props.appUrl}>
      <EmailText>Zdravo {props.name},</EmailText>
      <EmailText>
        primili smo vaš upit: <strong>{props.serviceName}</strong>, {props.cityName},{" "}
        {props.dateText}. Šaljemo ga firmama koje rade u vašem gradu, a ponude stižu na ovaj email.
      </EmailText>
      {props.estimateText ? (
        <EmailText>Okvirna cena: {props.estimateText}. Tačnu cenu daje firma u ponudi.</EmailText>
      ) : null}
      <EmailButton href={props.trackUrl}>Prati upit i ponude</EmailButton>
      <EmailSmall>
        Sačuvajte ovaj email – link je vaš lični pristup upitu, bez lozinke. Ne prosleđujte ga
        drugima.
      </EmailSmall>
    </EmailLayout>
  );
}
