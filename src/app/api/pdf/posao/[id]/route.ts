import { createElement } from "react";

import { requestItems } from "@/components/requests/request-details";
import { db } from "@/lib/db";
import { jobAddresses } from "@/lib/jobs";
import { addressDetailParts } from "@/lib/request-address";
import { DeliveryNote, type DeliveryNoteData } from "@/lib/pdf/delivery-note";
import { pdfResponse } from "@/lib/pdf/render";
import { assignedDriver, getCurrentUser, staffMembers } from "@/lib/permissions";

export const dynamic = "force-dynamic";

/** Tovarni list posla – samo za članove firme kojoj posao pripada. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  const { id } = await params;
  const job = await db.job.findFirst({
    where: {
      id,
      OR: [{ company: { members: staffMembers(user.id) } }, { driver: assignedDriver(user.id) }],
    },
    include: {
      company: {
        select: {
          name: true,
          phone: true,
          email: true,
          pib: true,
          city: { select: { name: true } },
        },
      },
      customer: { select: { name: true, phone: true } },
      vehicle: { select: { name: true, plate: true } },
      request: {
        select: {
          items: true,
          description: true,
          valuablesNote: true,
          workers: true,
          needsAssembly: true,
          needsPacking: true,
          note: true,
          addresses: { orderBy: { position: "asc" } },
        },
      },
    },
  });
  if (!job) return new Response("Not found", { status: 404 });

  const r = job.request;
  const data: DeliveryNoteData = {
    number: `K-${job.id.slice(0, 8).toUpperCase()}`,
    company: { ...job.company, city: job.company.city.name },
    date: job.date,
    time: job.time,
    title: job.title,
    customer: job.customer,
    vehicle: job.vehicle,
    addresses: r
      ? r.addresses.map((a) => ({
          kind: a.kind,
          address: a.address,
          details: [...addressDetailParts(a), a.accessNote].filter(Boolean).join(", "),
        }))
      : jobAddresses(job),
    items: r ? requestItems(r.items) : [],
    description: [r?.description, job.description].filter(Boolean).join("\n") || null,
    valuablesNote: r?.valuablesNote ?? null,
    services: r
      ? [
          r.workers ? `${r.workers} ${r.workers === 1 ? "radnik" : "radnika"}` : "",
          r.needsAssembly ? "demontaža i montaža" : "",
          r.needsPacking ? "pakovanje" : "",
        ].filter(Boolean)
      : [],
    clientNote: r?.note ?? null,
    agreedAmount: job.agreedAmount,
  };
  return pdfResponse(createElement(DeliveryNote, { d: data }), `tovarni-list-${data.number}.pdf`);
}
