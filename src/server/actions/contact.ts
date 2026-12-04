"use server";

import { headers } from "next/headers";
import { createElement } from "react";

import { ContactMessageEmail } from "@/lib/email/templates/contact";
import { sendEmail } from "@/lib/email/send";
import { appUrl } from "@/lib/env";
import { clientIp, createRateLimiter } from "@/lib/rate-limit";
import { verifyTurnstile } from "@/lib/turnstile";
import { CONTACT_TOPICS, contactSchema, type ContactInput } from "@/lib/validation/contact";
import { normalizePhone } from "@/lib/validation/phone";

import { GENERIC_ERROR, invalid, type ActionResult } from "./types";

// Najviše 5 poruka na sat sa iste IP adrese.
const limiter = createRateLimiter({ windowMs: 60 * 60 * 1000, max: 5 });

/** Kontakt forma: poruka ide administratoru na ADMIN_EMAIL. */
export async function sendContactMessage(input: ContactInput): Promise<ActionResult> {
  const parsed = contactSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const d = parsed.data;

  const ip = clientIp(await headers());
  if (!limiter.check(ip).ok) {
    return { ok: false, error: "Poslali ste previše poruka. Pokušajte ponovo za sat vremena." };
  }
  if (!(await verifyTurnstile(d.turnstileToken, ip))) {
    return { ok: false, error: "Provera da niste robot nije uspela. Osvežite stranicu." };
  }

  const admin = process.env.ADMIN_EMAIL;
  if (!admin) {
    console.error("[contact] ADMIN_EMAIL nije postavljen – poruka nije poslata.");
    return { ok: false, error: GENERIC_ERROR };
  }
  const topic = CONTACT_TOPICS.find((t) => t.value === d.topic)?.label ?? "Ostalo";
  const res = await sendEmail({
    to: admin,
    subject: `Kontakt (${topic}): ${d.name}`,
    template: "contact_message",
    react: createElement(ContactMessageEmail, {
      appUrl: appUrl(),
      name: d.name,
      email: d.email,
      phone: d.phone ? normalizePhone(d.phone) : null,
      topic,
      message: d.message,
    }),
  });
  if (res.status === "failed") return { ok: false, error: GENERIC_ERROR };
  return { ok: true };
}
