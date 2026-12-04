"use server";

import { revalidatePath } from "next/cache";
import { createElement } from "react";

import { db } from "@/lib/db";
import { sendEmail } from "@/lib/email/send";
import { NewOfferClientEmail } from "@/lib/email/templates/request-flow";
import { appUrl } from "@/lib/env";
import { formatRsd, fromDateInputValue, todayInBelgrade, toDateInputValue } from "@/lib/format";
import { requireCompanyMember } from "@/lib/permissions";
import {
  type DeclineInput,
  declineSchema,
  type OfferInput,
  offerSchema,
} from "@/lib/validation/offer";
import { subscriptionView } from "@/server/services/billing";

import { type ActionResult, invalid } from "./types";

/** Firma sme da odgovori samo na upit koji joj je poslat i koji je još otvoren. */
async function openRecipient(companyId: string, requestId: string) {
  return db.requestRecipient.findFirst({
    where: { companyId, requestId, request: { status: { in: ["NEW", "OFFERS"] } } },
    select: {
      id: true,
      status: true,
      request: {
        select: {
          id: true,
          date: true,
          publicToken: true,
          customerName: true,
          customerEmail: true,
          status: true,
        },
      },
      company: { select: { name: true } },
    },
  });
}

/** F6: „Pošalji ponudu“ – jedna ponuda po firmi po upitu, email klijentu. */
export async function sendOffer(
  companyId: string,
  requestId: string,
  input: OfferInput,
): Promise<ActionResult> {
  await requireCompanyMember(companyId);
  const recipient = await openRecipient(companyId, requestId);
  if (!recipient) return { ok: false, error: "Upit više nije otvoren." };
  if (recipient.status === "OFFERED")
    return { ok: false, error: "Već ste poslali ponudu za ovaj upit." };
  if (recipient.status === "DECLINED") return { ok: false, error: "Odbili ste ovaj upit." };
  if ((await subscriptionView(companyId))?.state.status === "EXPIRED") {
    return {
      ok: false,
      error: "Paket je istekao. Produžite ga na stranici Paket da biste slali ponude.",
    };
  }

  const parsed = offerSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const d = parsed.data;
  const lastDay = toDateInputValue(recipient.request.date);
  if (d.validUntil < todayInBelgrade() || d.validUntil > lastDay) {
    return {
      ok: false,
      error: "Ponuda važi od danas do datuma prevoza.",
      fieldErrors: { validUntil: `Najkasnije ${lastDay.split("-").reverse().join(".")}.` },
    };
  }

  const offer = await db.$transaction(async (tx) => {
    const created = await tx.offer.create({
      data: {
        requestId,
        companyId,
        amount: d.amount,
        includes: d.includes,
        validUntil: fromDateInputValue(d.validUntil),
        note: d.note || null,
      },
      select: { id: true },
    });
    await tx.requestRecipient.update({ where: { id: recipient.id }, data: { status: "OFFERED" } });
    await tx.request.updateMany({
      where: { id: requestId, status: "NEW" },
      data: { status: "OFFERS" },
    });
    return created;
  });

  await sendEmail({
    to: recipient.request.customerEmail,
    subject: `Nova ponuda: ${recipient.company.name} – ${formatRsd(d.amount)}`,
    template: "new_offer_client",
    entityId: offer.id,
    once: true,
    react: createElement(NewOfferClientEmail, {
      name: recipient.request.customerName.split(" ")[0],
      companyName: recipient.company.name,
      amountText: formatRsd(d.amount),
      url: `${appUrl()}/upit/${recipient.request.publicToken}`,
      appUrl: appUrl(),
    }),
  });
  revalidatePath("/panel", "layout");
  return { ok: true };
}

/** F6: „Odbij“ uz razlog (klijent to ne vidi kao ponudu; firma ostaje na listi primalaca). */
export async function declineRequest(
  companyId: string,
  requestId: string,
  input: DeclineInput,
): Promise<ActionResult> {
  await requireCompanyMember(companyId);
  const recipient = await openRecipient(companyId, requestId);
  if (!recipient || recipient.status === "OFFERED")
    return { ok: false, error: "Upit više ne može da se odbije." };
  const parsed = declineSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  await db.requestRecipient.update({
    where: { id: recipient.id },
    data: {
      status: "DECLINED",
      declineReason: parsed.data.note
        ? `${parsed.data.reason}: ${parsed.data.note}`
        : parsed.data.reason,
    },
  });
  revalidatePath("/panel", "layout");
  return { ok: true };
}
