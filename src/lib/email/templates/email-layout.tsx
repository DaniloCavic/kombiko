import {
  Body,
  Container,
  Head,
  Hr,
  Html,
  Link,
  Preview,
  Section,
  Text,
} from "@react-email/components";
import type { ReactNode } from "react";

const colors = {
  brand: "#0B2D6B",
  text: "#171717",
  muted: "#737373",
  border: "#E5E7EB",
  accent: "#14B8A6",
  background: "#E5E7EB",
};

export type EmailLayoutProps = {
  preview: string;
  appUrl: string;
  children: ReactNode;
};

/** Zajednički okvir za sve emailove: logo gore, footer dole. */
export function EmailLayout({ preview, appUrl, children }: EmailLayoutProps) {
  return (
    <Html lang="sr">
      <Head />
      <Preview>{preview}</Preview>
      <Body
        style={{
          backgroundColor: colors.background,
          fontFamily: "Inter, Helvetica, Arial, sans-serif",
          margin: 0,
          padding: "24px 0",
        }}
      >
        <Container
          style={{
            backgroundColor: "#ffffff",
            border: `1px solid ${colors.border}`,
            borderRadius: 8,
            maxWidth: 560,
            padding: "32px 28px",
          }}
        >
          {/* Privremeni tekstualni logo – zameniti slikom kad logo bude gotov */}
          <Section style={{ marginBottom: 24 }}>
            <Link
              href={appUrl}
              style={{ color: colors.brand, fontSize: 24, fontWeight: 700, textDecoration: "none" }}
            >
              Kombiko
            </Link>
          </Section>

          <Section style={{ color: colors.text, fontSize: 16, lineHeight: "24px" }}>
            {children}
          </Section>

          <Hr style={{ borderColor: colors.border, margin: "32px 0 16px" }} />
          <Text style={{ color: colors.muted, fontSize: 12, lineHeight: "18px", margin: 0 }}>
            Kombiko – kombi prevoz, selidbe i dostava u Srbiji.
            <br />
            Ovaj email je poslat automatski, nemojte odgovarati na njega.
            <br />
            <Link href={`${appUrl}/privatnost`} style={{ color: colors.muted }}>
              Politika privatnosti
            </Link>
            {" · "}
            <Link href={`${appUrl}/kontakt`} style={{ color: colors.muted }}>
              Kontakt
            </Link>
          </Text>
        </Container>
      </Body>
    </Html>
  );
}

export function EmailButton({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Section style={{ margin: "24px 0" }}>
      <Link
        href={href}
        style={{
          backgroundColor: colors.brand,
          borderRadius: 6,
          color: "#ffffff",
          display: "inline-block",
          fontSize: 16,
          fontWeight: 600,
          padding: "12px 20px",
          textDecoration: "none",
        }}
      >
        {children}
      </Link>
    </Section>
  );
}

export function EmailText({ children }: { children: ReactNode }) {
  return <Text style={{ fontSize: 16, lineHeight: "24px", margin: "0 0 16px" }}>{children}</Text>;
}

export function EmailSmall({ children }: { children: ReactNode }) {
  return (
    <Text style={{ color: colors.muted, fontSize: 13, lineHeight: "20px", margin: "0 0 8px" }}>
      {children}
    </Text>
  );
}
