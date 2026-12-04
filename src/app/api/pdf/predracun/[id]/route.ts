import { createElement } from "react";
import QRCode from "qrcode";

import { db } from "@/lib/db";
import { ipsQrPayload } from "@/lib/payments";
import { PLAN_LABELS } from "@/lib/plans";
import { InvoiceDoc } from "@/lib/pdf/invoice";
import { pdfResponse } from "@/lib/pdf/render";
import { getCurrentUser, staffMembers } from "@/lib/permissions";
import { getPaymentAccount } from "@/server/services/billing";

export const dynamic = "force-dynamic";

/** Predračun ili račun paketa – član firme ili admin. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  const { id } = await params;
  const invoice = await db.invoice.findFirst({
    where: {
      id,
      ...(user.role === "ADMIN" ? {} : { company: { members: staffMembers(user.id) } }),
    },
    include: {
      company: {
        select: {
          name: true,
          email: true,
          phone: true,
          pib: true,
          mb: true,
          city: { select: { name: true } },
        },
      },
    },
  });
  if (!invoice) return new Response("Not found", { status: 404 });

  const platform = await getPaymentAccount();
  const planName = PLAN_LABELS[invoice.planCode];
  const payload =
    invoice.kind === "PROFORMA" && invoice.status === "ISSUED"
      ? ipsQrPayload({
          account: platform.accountNumber,
          recipient: `${platform.recipientName}, ${platform.recipientAddress}`,
          amountRsd: invoice.amountRsd,
          purpose: `Kombiko ${planName}${invoice.topUpDays !== null ? " doplata" : ""} ${invoice.number}`,
          reference: invoice.referenceNumber,
        })
      : null;
  const qrDataUrl = payload
    ? await QRCode.toDataURL(payload, { errorCorrectionLevel: "M", margin: 1, width: 360 })
    : null;

  return pdfResponse(
    createElement(InvoiceDoc, {
      d: {
        kind: invoice.kind,
        number: invoice.number,
        issuedAt: invoice.createdAt,
        status: invoice.status,
        paidAt: invoice.paidAt,
        periodEnd: invoice.periodEnd,
        platform,
        company: { ...invoice.company, city: invoice.company.city.name },
        planName,
        vehicleCount: invoice.vehicleCount,
        months: invoice.months,
        topUpDays: invoice.topUpDays,
        pricePerVehicleRsd: invoice.pricePerVehicleRsd,
        amountRsd: invoice.amountRsd,
        reference: invoice.referenceNumber,
        qrDataUrl,
      },
    }),
    `${invoice.number}.pdf`,
  );
}
