import { EmailButton, EmailLayout, EmailSmall, EmailText } from "./email-layout";

export type ResetPasswordProps = { name: string; url: string; appUrl: string };

export function ResetPassword({ name, url, appUrl }: ResetPasswordProps) {
  return (
    <EmailLayout preview="Promena lozinke na Kombiko nalogu" appUrl={appUrl}>
      <EmailText>Zdravo {name},</EmailText>
      <EmailText>
        dobili smo zahtev za promenu lozinke. Kliknite na dugme ispod i unesite novu lozinku.
      </EmailText>
      <EmailButton href={url}>Postavi novu lozinku</EmailButton>
      <EmailSmall>Link važi 1 sat.</EmailSmall>
      <EmailSmall>
        Ako niste Vi tražili promenu lozinke, zanemarite ovaj email – lozinka ostaje ista.
      </EmailSmall>
    </EmailLayout>
  );
}

ResetPassword.PreviewProps = {
  name: "Marko",
  url: "http://localhost:3000/nova-lozinka?token=primer",
  appUrl: "http://localhost:3000",
} satisfies ResetPasswordProps;
