import { EmailLayout, EmailSmall, EmailText } from "./email-layout";

/** Poruka sa stranice /kontakt – stiže administratoru. */
export function ContactMessageEmail(p: {
  appUrl: string;
  name: string;
  email: string;
  phone: string | null;
  topic: string;
  message: string;
}) {
  return (
    <EmailLayout preview={`Poruka sa sajta: ${p.topic}`} appUrl={p.appUrl}>
      <EmailText>
        <strong>Tema:</strong> {p.topic}
        <br />
        <strong>Ime:</strong> {p.name}
        <br />
        <strong>Email:</strong> {p.email}
        {p.phone ? (
          <>
            <br />
            <strong>Telefon:</strong> {p.phone}
          </>
        ) : null}
      </EmailText>
      {p.message.split(/\n+/).map((line, i) => (
        <EmailText key={i}>{line}</EmailText>
      ))}
      <EmailSmall>Odgovorite direktno na email pošiljaoca.</EmailSmall>
    </EmailLayout>
  );
}
