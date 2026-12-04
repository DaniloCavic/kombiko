import { ArrowLeft, Phone } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { DeclineRequestForm } from "@/components/offers/decline-form";
import { OfferForm } from "@/components/offers/offer-form";
import { RequestDetails, estimateText } from "@/components/requests/request-details";
import { db } from "@/lib/db";
import {
  addDays,
  formatDateOnly,
  formatRsd,
  todayInBelgrade,
  toDateInputValue,
} from "@/lib/format";
import { requireActiveCompany } from "@/lib/permissions";
import { hasFeature } from "@/lib/plans";
import { tripPrice } from "@/lib/return-trips";
import { estimateForCompany } from "@/server/services/estimate";

export const metadata: Metadata = { title: "Upit" };

/** F6: detalji upita za firmu primaoca; prvo otvaranje označava upit kao pregledan. */
export default async function RequestDetailPage({ params }: PageProps<"/panel/upiti/[id]">) {
  const { id } = await params;
  const { company } = await requireActiveCompany(`/panel/upiti/${id}`);

  const recipient = await db.requestRecipient.findUnique({
    where: { requestId_companyId: { requestId: id, companyId: company.companyId } },
    select: { id: true, status: true, declineReason: true },
  });
  if (!recipient) notFound();
  if (recipient.status === "SENT") {
    await db.requestRecipient.update({
      where: { id: recipient.id },
      data: { status: "VIEWED", viewedAt: new Date() },
    });
  }

  const [request, priceList, sub] = await Promise.all([
    db.request.findUniqueOrThrow({
      where: { id },
      include: {
        serviceType: { select: { name: true } },
        city: { select: { name: true, lat: true, lng: true, radiusKm: true } },
        addresses: { orderBy: { position: "asc" } },
        photos: { orderBy: { position: "asc" }, select: { id: true, note: true } },
        offers: { where: { companyId: company.companyId } },
        job: { select: { id: true, companyId: true } },
        returnTrip: {
          select: {
            id: true,
            companyId: true,
            fromName: true,
            toName: true,
            priceType: true,
            fixedPrice: true,
            discountPct: true,
          },
        },
        _count: { select: { recipients: true } },
      },
    }),
    db.priceList.findUnique({ where: { companyId: company.companyId } }),
    db.subscription.findUnique({
      where: { companyId: company.companyId },
      select: { planCode: true, status: true },
    }),
  ]);
  const pdfOffers = hasFeature(sub, "pdf_offers");
  const offer = request.offers[0] ?? null;
  const open = request.status === "NEW" || request.status === "OFFERS";
  const canAnswer = open && (recipient.status === "SENT" || recipient.status === "VIEWED");
  // F14: upit sa prazne ture – ponuda je unapred popunjena cenom ture (fiksna ili cenovnik − popust).
  const trip = request.returnTrip?.companyId === company.companyId ? request.returnTrip : null;
  const estimate = canAnswer ? await estimateForCompany(priceList, request) : null;
  const suggested =
    trip && canAnswer
      ? trip.priceType === "FIXED"
        ? trip.fixedPrice
        : (request.estimateMin ?? (estimate !== null ? tripPrice(trip, estimate) : null))
      : estimate;

  const today = todayInBelgrade();
  const lastDay = toDateInputValue(request.date);
  const defaultValid = addDays(today, 3) < lastDay ? addDays(today, 3) : lastDay;

  return (
    <div className="grid max-w-2xl gap-4">
      <Link href="/panel/upiti" className="text-muted-foreground flex items-center gap-1 text-sm">
        <ArrowLeft className="size-4" aria-hidden /> Svi upiti
      </Link>

      <section className="bg-card grid gap-2 rounded-xl border p-4">
        {trip ? (
          <Link
            href={`/panel/ture/${trip.id}`}
            className="w-fit rounded-full border border-emerald-300 bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-800"
          >
            Prazna tura: {trip.fromName} → {trip.toName}
          </Link>
        ) : null}
        <h1 className="text-xl font-semibold">
          {request.serviceType.name} · {request.city.name}
        </h1>
        <p className="text-sm">
          {formatDateOnly(request.date)}{" "}
          {request.flexible ? "(fleksibilno vreme)" : `u ${request.timeFrom}`}
        </p>
        <p className="text-sm">
          <b>{request.customerName}</b>
          {" · "}
          <a
            href={`tel:${request.customerPhone}`}
            className="text-brand inline-flex items-center gap-1 font-medium"
          >
            <Phone className="size-3.5" aria-hidden />
            {request.customerPhone}
          </a>
        </p>
        <p className="text-muted-foreground text-sm">
          {trip
            ? "Upit je sa vaše prazne ture i stigao je samo vama. Ponuda je popunjena cenom ture."
            : request.targetCompanyId === company.companyId
              ? "Klijent je upit poslao samo vama."
              : `Upit je poslat firmama u blizini (ukupno ${request._count.recipients}).`}
          {estimateText(request.estimateMin, request.estimateMax)
            ? ` Klijent je video okvirno ${estimateText(request.estimateMin, request.estimateMax)}.`
            : ""}
        </p>
      </section>

      <RequestDetails
        request={request}
        photoUrl={(photoId) => `/api/request-photo/firm/${photoId}`}
      />

      {offer ? (
        <section className="bg-card grid gap-1 rounded-xl border p-4 text-sm">
          <h2 className="font-semibold">Vaša ponuda</h2>
          <p className="text-2xl font-bold">{formatRsd(offer.amount)}</p>
          {offer.includes ? <p>Uključeno: {offer.includes}</p> : null}
          {offer.note ? <p className="text-muted-foreground">{offer.note}</p> : null}
          <p className="text-muted-foreground">Važi do {formatDateOnly(offer.validUntil)}</p>
          {pdfOffers ? (
            <a
              href={`/api/pdf/ponuda/${offer.id}`}
              target="_blank"
              className="text-brand font-medium underline"
            >
              PDF ponude (sa vašim logom)
            </a>
          ) : (
            <p className="text-muted-foreground">
              PDF ponude sa logom je deo{" "}
              <Link href="/panel/paket" className="underline">
                Pro paketa
              </Link>
              .
            </p>
          )}
          <p className="mt-1 font-medium">
            {offer.status === "ACCEPTED"
              ? "Klijent je prihvatio vašu ponudu. Posao je u vašem kalendaru."
              : offer.status === "REJECTED"
                ? "Klijent je izabrao drugu firmu."
                : request.status === "CANCELLED"
                  ? "Klijent je otkazao upit."
                  : "Čeka odluku klijenta."}
          </p>
          {request.job && request.job.companyId === company.companyId ? (
            <Link
              href={`/panel/poslovi/${request.job.id}`}
              className="text-brand font-medium underline"
            >
              Otvori posao
            </Link>
          ) : null}
        </section>
      ) : recipient.status === "DECLINED" ? (
        <p className="bg-muted rounded-xl p-4 text-sm">
          Odbili ste ovaj upit ({recipient.declineReason}).
        </p>
      ) : !open || recipient.status === "LOST" ? (
        <p className="bg-muted rounded-xl p-4 text-sm">
          {request.status === "CANCELLED"
            ? "Klijent je otkazao upit."
            : request.status === "EXPIRED"
              ? "Upit je istekao."
              : "Klijent je izabrao drugu firmu."}
        </p>
      ) : (
        <>
          <OfferForm
            companyId={company.companyId}
            requestId={request.id}
            suggested={suggested}
            hasPriceList={!!priceList}
            today={today}
            lastDay={lastDay}
            defaultValid={defaultValid}
            defaultIncludes={defaultIncludes(request)}
            exact={!!trip}
          />
          <DeclineRequestForm companyId={company.companyId} requestId={request.id} />
        </>
      )}
    </div>
  );
}

function defaultIncludes(r: { workers: number; needsAssembly: boolean; needsPacking: boolean }) {
  const parts = ["Kombi i vozač"];
  if (r.workers > 0) parts.push(`${r.workers} ${r.workers === 1 ? "radnik" : "radnika"}`);
  if (r.needsAssembly) parts.push("demontaža i montaža");
  if (r.needsPacking) parts.push("pakovanje");
  return parts.join(", ") + ".";
}
