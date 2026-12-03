import { CircleCheck, Clock } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { RequestDetails } from "@/components/requests/request-details";
import { db } from "@/lib/db";
import { formatDateOnly, formatRsd } from "@/lib/format";

export const metadata: Metadata = { title: "Vaš upit", robots: { index: false, follow: false } };

/** K6 (početna verzija): status i detalji upita. Ponude i telefoni firmi dolaze u Sprintu 3. */
export default async function RequestStatusPage({
  params,
  searchParams,
}: PageProps<"/upit/[token]">) {
  const { token } = await params;
  const { poslato } = await searchParams;
  const request = await db.request.findUnique({
    where: { publicToken: token },
    include: {
      serviceType: { select: { name: true } },
      city: { select: { name: true } },
      addresses: { orderBy: { position: "asc" } },
      photos: { orderBy: { position: "asc" }, select: { id: true, note: true } },
    },
  });
  if (!request) notFound();
  const target = request.targetCompanyId
    ? await db.company.findUnique({
        where: { id: request.targetCompanyId },
        select: { name: true },
      })
    : null;

  return (
    <div className="mx-auto grid max-w-2xl gap-6 px-4 py-8">
      {poslato ? (
        <div className="border-brand-accent/50 bg-brand-accent/10 flex gap-3 rounded-xl border p-4">
          <CircleCheck className="text-brand-accent size-6 shrink-0" aria-hidden />
          <div>
            <h1 className="text-xl font-bold">Upit je poslat</h1>
            <p className="text-sm">
              Poslali smo vam email sa linkom do ove stranice. Ponude firmi stižu na{" "}
              {request.customerEmail}.
            </p>
          </div>
        </div>
      ) : (
        <h1 className="text-2xl font-bold">Vaš upit</h1>
      )}

      <section className="bg-card grid gap-2 rounded-xl border p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-semibold">
            {request.serviceType.name} · {request.city.name}
          </h2>
          <span className="bg-muted inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium">
            <Clock className="size-3" aria-hidden /> Primljen
          </span>
        </div>
        <p className="text-muted-foreground text-sm">
          {formatDateOnly(request.date)}{" "}
          {request.flexible ? "(fleksibilno vreme)" : `u ${request.timeFrom}`}
          {target ? ` · samo za firmu ${target.name}` : " · do 3 firme u gradu"}
        </p>
        {request.estimateMin && request.estimateMax ? (
          <p className="text-lg font-semibold">
            Okvirno {formatRsd(request.estimateMin)} – {formatRsd(request.estimateMax)}
          </p>
        ) : null}
        <p className="text-muted-foreground text-sm">
          Firme pregledaju upit i šalju ponude. Čim stigne prva, javljamo vam emailom; ponude ćete
          videti i ovde.
        </p>
      </section>

      <RequestDetails
        request={request}
        photoUrl={(id: string) => `/api/request-photo/${token}/${id}`}
      />
    </div>
  );
}
