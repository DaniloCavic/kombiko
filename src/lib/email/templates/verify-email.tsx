import { EmailButton, EmailLayout, EmailSmall, EmailText } from "./email-layout";

export type VerifyEmailProps = { name: string; url: string; appUrl: string };

export function VerifyEmail({ name, url, appUrl }: VerifyEmailProps) {
  return (
    <EmailLayout preview="Potvrdite svoju email adresu" appUrl={appUrl}>
      <EmailText>Zdravo {name},</EmailText>
      <EmailText>
        hvala što ste se registrovali na Kombiko. Kliknite na dugme ispod da potvrdite svoju email
        adresu.
      </EmailText>
      <EmailButton href={url}>Potvrdi email</EmailButton>
      <EmailSmall>Link važi 24 sata.</EmailSmall>
      <EmailSmall>Ako niste Vi napravili nalog, slobodno zanemarite ovaj email.</EmailSmall>
    </EmailLayout>
  );
}

VerifyEmail.PreviewProps = {
  name: "Marko",
  url: "http://localhost:3000/api/auth/verify-email?token=primer",
  appUrl: "http://localhost:3000",
} satisfies VerifyEmailProps;
