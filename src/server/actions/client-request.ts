"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { createElement } from "react";

import { db } from "@/lib/db";
import { sendEmail } from "@/lib/email/send";
import { pushSafely, sendPushToCompanyStaff } from "@/lib/push";
import {
  OfferAcceptedClientEmail,
  OfferAcceptedCompanyEmail,
  RequestCancelledCompanyEmail,
} from "@/lib/email/templates/request-flow";
import { appUrl } from "@/lib/env";
import { formatRsd, todayInBelgrade, toDateInputValue } from "@/lib/format";
import { clientIp, createRateLimiter } from "@/lib/rate-limit";
import { dateText } from "@/server/services/dispatch";

import { type ActionResult, GENERIC_ERROR } from "./types";

/** Klijent nema nalog: pravo daje dugačak token iz linka, a broj pokušaja ograničavamo po IP-u. */
const limiter = createRateLimiter({ windowMs: 10 * 60 * 1000, max: 20 });
const OPEN = ["NEW", "OFFERS"] as const;

async function limited(): Promise<boolean> {
  return !limiter.check(clientIp(await headers())).ok;
}

class Conflict extends Error {}

/** K6: klijent prihvata ponudu → posao kod firme, ostale ponude odbijene; email izabranoj firmi i klijentu. */
export async function acceptOffer(token: string, offerId: string): Promise<ActionResult> {
  if (await limited()) return { ok: false, error: "Previše pokušaja. Sačekajte nekoliko minuta." };
  if (typeof token !== "string" || typeof offerId !== "string")
    return { ok: false, error: GENERIC_ERROR };

  const request = await db.request.findUnique({
    where: { publicToken: token },
    select: {
      id: true,
      status: true,
      date: true,
      timeFrom: true,
      flexible: true,
      customerName: true,
      customerPhone: true,
      customerEmail: true,
      serviceType: { select: { name: true } },
      offers: {
        select: {
          id: true,
          companyId: true,
          amount: true,
          status: true,
          validUntil: true,
          company: { select: { email: true, name: true, phone: true } },
        },
      },
    },
  });
  if (!request) return { ok: false, error: GENERIC_ERROR };
  if (!OPEN.includes(request.status as (typeof OPEN)[number])) {
    return { ok: false, error: "Ovaj upit je već zatvoren." };
  }
  const offer = request.offers.find((o) => o.id === offerId);
  if (!offer || offer.status !== "SENT") return { ok: false, error: "Ova ponuda više ne važi." };
  if (toDateInputValue(offer.validUntil) < todayInBelgrade()) {
    return { ok: false, error: "Ova ponuda je istekla. Izaberite drugu ili pozovite firmu." };
  }

  try {
    await db.$transaction(async (tx) => {
      // Uslov na statusu sprečava dvostruko prihvatanje (dva klika, dva taba).
      const closed = await tx.request.updateMany({
        where: { id: request.id, status: { in: [...OPEN] } },
        data: { status: "ACCEPTED" },
      });
      if (closed.count !== 1) throw new Conflict();
      // F14: prihvaćena ponuda za upit sa prazne ture → tura je rezervisana (v1: jedna rezervacija).
      await tx.returnTrip.updateMany({
        where: {
          requests: { some: { id: request.id } },
          companyId: offer.companyId,
          status: "OPEN",
        },
        data: { status: "BOOKED" },
      });
      await tx.offer.update({ where: { id: offer.id }, data: { status: "ACCEPTED" } });
      await tx.offer.updateMany({
        where: { requestId: request.id, id: { not: offer.id }, status: "SENT" },
        data: { status: "REJECTED" },
      });
      await tx.requestRecipient.updateMany({
        where: {
          requestId: request.id,
          companyId: { not: offer.companyId },
          status: { not: "DECLINED" },
        },
        data: { status: "LOST" },
      });

      const existing = await tx.customer.findFirst({
        where: { companyId: offer.companyId, phone: request.customerPhone },
        select: { id: true },
      });
      const customer =
        existing ??
        (await tx.customer.create({
          data: {
            companyId: offer.companyId,
            name: request.customerName,
            phone: request.customerPhone,
            email: request.customerEmail,
          },
          select: { id: true },
        }));
      await tx.job.create({
        data: {
          companyId: offer.companyId,
          requestId: request.id,
          offerId: offer.id,
          customerId: customer.id,
          date: request.date,
          time: request.flexible ? null : request.timeFrom,
          title: `${request.serviceType.name} – ${request.customerName}`,
          agreedAmount: offer.amount,
        },
      });
    });
  } catch (e) {
    if (e instanceof Conflict) return { ok: false, error: "Ovaj upit je već zatvoren." };
    console.error("[request] accept failed:", e);
    return { ok: false, error: GENERIC_ERROR };
  }

  const when = dateText(request);
  const base = appUrl();
  await pushSafely(
    sendPushToCompanyStaff(offer.companyId, {
      title: "Ponuda prihvaćena!",
      body: `${request.customerName} – ${request.serviceType.name}, ${when}, ${formatRsd(offer.amount)}`,
      url: `/panel/upiti/${request.id}`,
      tag: `offer-${offer.id}`,
    }),
  );
  await sendEmail({
    to: offer.company.email,
    subject: `Ponuda prihvaćena: ${request.serviceType.name}, ${when}`,
    template: "offer_accepted_company",
    entityId: offer.id,
    once: true,
    react: createElement(OfferAcceptedCompanyEmail, {
      customerName: request.customerName,
      customerPhone: request.customerPhone,
      dateText: when,
      amountText: formatRsd(offer.amount),
      url: `${base}/panel/upiti/${request.id}`,
      appUrl: base,
    }),
  });
  if (request.customerEmail) {
    await sendEmail({
      to: request.customerEmail,
      subject: `Prihvatili ste ponudu – ${offer.company.name}, ${when}`,
      template: "offer_accepted_client",
      entityId: offer.id,
      once: true,
      react: createElement(OfferAcceptedClientEmail, {
        name: request.customerName.split(" ")[0],
        companyName: offer.company.name,
        companyPhone: offer.company.phone,
        dateText: when,
        amountText: formatRsd(offer.amount),
        url: `${base}/upit/${token}`,
        appUrl: base,
      }),
    });
  }
  revalidatePath(`/upit/${token}`);
  return { ok: true };
}

/** K6: klijent otkazuje upit dok nije izabrao ponudu; firme koje su ga dobile dobijaju email. */
export async function cancelRequest(token: string): Promise<ActionResult> {
  if (await limited()) return { ok: false, error: "Previše pokušaja. Sačekajte nekoliko minuta." };
  if (typeof token !== "string") return { ok: false, error: GENERIC_ERROR };

  const request = await db.request.findUnique({
    where: { publicToken: token },
    select: {
      id: true,
      date: true,
      timeFrom: true,
      flexible: true,
      serviceType: { select: { name: true } },
      recipients: {
        where: { status: { not: "DECLINED" } },
        select: { companyId: true, company: { select: { email: true } } },
      },
    },
  });
  if (!request) return { ok: false, error: GENERIC_ERROR };

  const closed = await db.$transaction(async (tx) => {
    const r = await tx.request.updateMany({
      where: { id: request.id, status: { in: [...OPEN] } },
      data: { status: "CANCELLED" },
    });
    if (r.count === 1) {
      await tx.offer.updateMany({
        where: { requestId: request.id, status: "SENT" },
        data: { status: "REJECTED" },
      });
    }
    return r.count === 1;
  });
  if (!closed) return { ok: false, error: "Upit je već zatvoren i ne može da se otkaže." };

  const when = dateText(request);
  for (const r of request.recipients) {
    await sendEmail({
      to: r.company.email,
      subject: "Klijent je otkazao upit",
      template: "request_cancelled_company",
      entityId: `${request.id}:${r.companyId}`,
      once: true,
      react: createElement(RequestCancelledCompanyEmail, {
        serviceName: request.serviceType.name,
        dateText: when,
        appUrl: appUrl(),
      }),
    });
  }
  revalidatePath(`/upit/${token}`);
  return { ok: true };
}
