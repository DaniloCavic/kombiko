import { createElement } from "react";
import sharp from "sharp";

import { requestItems } from "@/components/requests/request-details";
import { db } from "@/lib/db";
import { OfferPdf, type OfferPdfData } from "@/lib/pdf/offer";
import { pdfResponse } from "@/lib/pdf/render";
import { getCurrentUser, staffMembers } from "@/lib/permissions";
import { hasFeature } from "@/lib/plans";
import { readObject } from "@/lib/storage";

export const dynamic = "force-dynamic";

/** Logo iz bucket-a kao PNG data URL (react-pdf ne čita WEBP). */
async function logoDataUrl(key: string | null): Promise<string | null> {
  if (!key) return null;
  const raw = await readObject(key);
  if (!raw) return null;
  try {
    const png = await sharp(raw)
      .resize(240, 240, { fit: "inside", withoutEnlargement: true })
      .png()
      .toBuffer();
    return `data:image/png;base64,${png.toString("base64")}`;
  } catch {
    return null;
  }
}

/**
 * PDF ponude (Pro funkcija pdf_offers). Otvara ga član firme koja je dala ponudu,
 * ili klijent sa tokenom svog upita (?t=…). Niko drugi.
 */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const token = new URL(req.url).searchParams.get("t");
  const offer = await db.offer.findUnique({
    where: { id },
    include: {
      company: {
        select: {
          id: true,
          name: true,
          phone: true,
          email: true,
          pib: true,
          mb: true,
          baseAddress: true,
          logoUrl: true,
          ratingAvg: true,
          ratingCount: true,
          city: { select: { name: true } },
          subscription: { select: { status: true, planCode: true } },
        },
      },
      request: {
        select: {
          publicToken: true,
          customerName: true,
          date: true,
          timeFrom: true,
          flexible: true,
          items: true,
          workers: true,
          needsAssembly: true,
          needsPacking: true,
          distanceKm: true,
          serviceType: { select: { name: true } },
          addresses: { orderBy: { position: "asc" }, select: { kind: true, address: true } },
        },
      },
    },
  });
  if (!offer) return new Response("Not found", { status: 404 });

  let allowed = token !== null && token === offer.request.publicToken;
  if (!allowed) {
    const user = await getCurrentUser();
    if (user) {
      const member = await db.company.findFirst({
        where: { id: offer.companyId, members: staffMembers(user.id) },
        select: { id: true },
      });
      allowed = member !== null;
    }
  }
  if (!allowed) return new Response("Not found", { status: 404 });
  if (!hasFeature(offer.company.subscription, "pdf_offers")) {
    return new Response("PDF ponude je deo Pro paketa.", { status: 403 });
  }

  const c = offer.company;
  const r = offer.request;
  const data: OfferPdfData = {
    number: `P-${offer.id.slice(0, 8).toUpperCase()}`,
    createdAt: offer.createdAt,
    validUntil: offer.validUntil,
    amount: offer.amount,
    includes: offer.includes,
    note: offer.note,
    company: {
      name: c.name,
      phone: c.phone,
      email: c.email,
      pib: c.pib,
      mb: c.mb,
      address: c.baseAddress,
      city: c.city.name,
      rating: c.ratingCount ? `${c.ratingAvg.toFixed(1).replace(".", ",")}/5 (${c.ratingCount} ocena)` : null,
      logo: await logoDataUrl(c.logoUrl),
    },
    request: {
      customerName: r.customerName,
      service: r.serviceType.name,
      date: r.date,
      timeFrom: r.timeFrom,
      flexible: r.flexible,
      addresses: r.addresses,
      items: requestItems(r.items),
      services: [
        r.workers ? `${r.workers} ${r.workers === 1 ? "radnik" : "radnika"}` : "",
        r.needsAssembly ? "demontaža i montaža" : "",
        r.needsPacking ? "pakovanje" : "",
      ].filter(Boolean),
      distanceKm: r.distanceKm,
    },
  };
  return pdfResponse(createElement(OfferPdf, { d: data }), `ponuda-${data.number}.pdf`);
}
