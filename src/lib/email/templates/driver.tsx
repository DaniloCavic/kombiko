import { EmailButton, EmailLayout, EmailSmall, EmailText } from "./email-layout";

/** Vlasnik je napravio nalog vozača. Lozinka se ne šalje emailom – vlasnik je kaže vozaču. */
export function DriverWelcomeEmail(p: {
  appUrl: string;
  name: string;
  companyName: string;
  email: string;
  loginUrl: string;
}) {
  return (
    <EmailLayout preview={`${p.companyName} vas je dodala kao vozača`} appUrl={p.appUrl}>
      <EmailText>Zdravo {p.name},</EmailText>
      <EmailText>
        Firma <strong>{p.companyName}</strong> vas je dodala kao vozača na Kombiku. U aplikaciji
        vidite svoje poslove za danas i narednih dana, adrese sa navigacijom, kontakt klijenta i
        tovarni list.
      </EmailText>
      <EmailText>
        Prijavite se emailom <strong>{p.email}</strong> i lozinkom koju vam je dao vlasnik firme.
        Lozinku posle možete da promenite u svom profilu.
      </EmailText>
      <EmailButton href={p.loginUrl}>Prijavi se</EmailButton>
      <EmailSmall>
        Nalog može biti prijavljen samo na jednom telefonu u isto vreme. Ako zaboravite lozinku,
        promenite je preko „Zaboravili ste lozinku“ na stranici za prijavu.
      </EmailSmall>
    </EmailLayout>
  );
}
