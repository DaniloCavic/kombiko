import "server-only";

import { render } from "@react-email/components";
import type { ReactElement } from "react";
import { Resend } from "resend";

import { db } from "@/lib/db";

export type SendEmailInput = {
  to: string;
  subject: string;
  /** Ključ šablona, upisuje se u NotificationLog (npr. "verify_email"). */
  template: string;
  /** Entitet na koji se email odnosi (upit, ponuda…). Uz `once` sprečava dupla slanja. */
  entityId?: string;
  /** Ako je true, isti šablon za isti entitet i primaoca šalje se samo jednom. */
  once?: boolean;
  react: ReactElement;
};

export type SendEmailResult = { status: "sent" | "skipped" | "failed" };

let resendClient: Resend | null = null;

function getResend(): Resend | null {
  const key = process.env.RESEND_API_KEY;
  if (!key) return null;
  resendClient ??= new Resend(key);
  return resendClient;
}

function emailFrom(): string {
  return process.env.EMAIL_FROM ?? "Kombiko <noreply@kombiko.rs>";
}

/**
 * Šalje email preko Resend-a i upisuje pokušaj u NotificationLog.
 * Bez RESEND_API_KEY (lokalni razvoj) email se ispisuje u terminal umesto slanja.
 */
export async function sendEmail(input: SendEmailInput): Promise<SendEmailResult> {
  const { to, subject, template, entityId, once, react } = input;

  if (once && entityId) {
    const already = await db.notificationLog.findFirst({
      where: { template, entityId, to, status: "SENT" },
      select: { id: true },
    });
    if (already) return { status: "skipped" };
  }

  const [html, text] = await Promise.all([render(react), render(react, { plainText: true })]);

  const resend = getResend();
  let error: string | null = null;

  if (!resend) {
    console.info(
      `\n[email] RESEND_API_KEY nije postavljen – email se ne šalje.\n` +
        `  Za: ${to}\n  Naslov: ${subject}\n  Šablon: ${template}\n\n${text}\n`,
    );
  } else {
    // Resend dozvoljava nekoliko zahteva u sekundi; kod „rate limit“ greške sačekaj i pokušaj ponovo.
    for (let attempt = 0; attempt < 4; attempt++) {
      error = null;
      try {
        // Staging: EMAIL_REDIRECT_TO šalje sve emailove na jednu adresu (Resend bez domena
        // dozvoljava samo adresu vlasnika naloga); pravi primalac je u naslovu.
        const redirect = process.env.EMAIL_REDIRECT_TO?.trim();
        const result = await resend.emails.send({
          from: emailFrom(),
          to: redirect || to,
          subject: redirect && redirect !== to ? `[za: ${to}] ${subject}` : subject,
          html,
          text,
        });
        if (result.error) error = `${result.error.name}: ${result.error.message}`;
      } catch (e) {
        error = e instanceof Error ? e.message : String(e);
      }
      if (!error || !/rate.?limit|too many/i.test(error)) break;
      await new Promise((r) => setTimeout(r, 700 * (attempt + 1)));
    }
  }

  await db.notificationLog.create({
    data: {
      to,
      template,
      entityId: entityId ?? null,
      status: error ? "FAILED" : "SENT",
      error,
    },
  });

  if (error) {
    console.error(`[email] Slanje šablona "${template}" nije uspelo: ${error}`);
    return { status: "failed" };
  }
  return { status: "sent" };
}
