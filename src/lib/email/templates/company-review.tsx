import { EmailButton, EmailLayout, EmailSmall, EmailText } from "./email-layout";

export function CompanyApprovedEmail(props: {
  companyName: string;
  profileUrl: string;
  appUrl: string;
}) {
  return (
    <EmailLayout preview="Vaša firma je odobrena na Kombiku" appUrl={props.appUrl}>
      <EmailText>Zdravo,</EmailText>
      <EmailText>
        firma <strong>{props.companyName}</strong> je odobrena. Vaš profil je sada javan, a čim
        klijenti iz Vaših gradova pošalju upit, stiže Vam email.
      </EmailText>
      <EmailButton href={props.profileUrl}>Pogledaj javni profil</EmailButton>
      <EmailSmall>
        Podelite link profila na Viberu, WhatsApp-u ili Facebook-u – iz panela, jednim klikom.
      </EmailSmall>
    </EmailLayout>
  );
}

export function CompanyRejectedEmail(props: {
  companyName: string;
  reason: string;
  panelUrl: string;
  appUrl: string;
}) {
  return (
    <EmailLayout preview="Profil firme treba dopuniti" appUrl={props.appUrl}>
      <EmailText>Zdravo,</EmailText>
      <EmailText>
        pregledali smo profil firme <strong>{props.companyName}</strong> i za sada ga ne možemo
        odobriti. Razlog:
      </EmailText>
      <EmailText>„{props.reason}“</EmailText>
      <EmailText>Ispravite profil u panelu i pošaljite ga ponovo na proveru.</EmailText>
      <EmailButton href={props.panelUrl}>Otvori panel</EmailButton>
    </EmailLayout>
  );
}

export function AdminCompanyPendingEmail(props: {
  companyName: string;
  cityName: string;
  adminUrl: string;
  appUrl: string;
}) {
  return (
    <EmailLayout preview="Nova firma čeka odobrenje" appUrl={props.appUrl}>
      <EmailText>
        Firma <strong>{props.companyName}</strong> ({props.cityName}) je završila podešavanje
        profila i čeka odobrenje.
      </EmailText>
      <EmailButton href={props.adminUrl}>Pregledaj firmu</EmailButton>
    </EmailLayout>
  );
}
