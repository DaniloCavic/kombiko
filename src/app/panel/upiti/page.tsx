import { Inbox } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { db } from "@/lib/db";
import { formatDateOnly, formatRsd } from "@/lib/format";
import { requireActiveCompany } from "@/lib/permissions";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Upiti" };

const OPEN = ["NEW", "OFFERS"] as const;

function badge(recipient: string, request: string) {
  if (request === "ACCEPTED")
    return recipient === "OFFERED" ? null : { text: "Zatvoren", tone: "muted" };
  if (request === "CANCELLED") return { text: "Otkazan", tone: "muted" };
  if (request === "EXPIRED") return { text: "Istekao", tone: "muted" };
  switch (recipient) {
    case "SENT":
      return { text: "Novo", tone: "new" };
    case "VIEWED":
      return { text: "Čeka odgovor", tone: "new" };
    case "OFFERED":
      return { text: "Ponuda poslata", tone: "ok" };
    case "DECLINED":
      return { text: "Odbijeno", tone: "muted" };
    case "LOST":
      return { text: "Izabrana druga firma", tone: "muted" };
  }
  return null;
}

/** F6: upiti koje je firma dobila – prvo oni koji čekaju odgovor. */
export default async function RequestsPage({ searchParams }: PageProps<"/panel/upiti">) {
  const { company } = await requireActiveCompany("/panel/upiti");
  const { arhiva } = await searchParams;
  const archive = arhiva === "1";

  const recipients = await db.requestRecipient.findMany({
    where: {
      companyId: company.companyId,
      ...(archive
        ? {
            OR: [
              { status: { in: ["DECLINED", "LOST"] } },
              { request: { status: { notIn: [...OPEN] } } },
            ],
          }
        : {
            status: { in: ["SENT", "VIEWED", "OFFERED"] },
            request: { status: { in: [...OPEN, "ACCEPTED"] } },
          }),
    },
    orderBy: [{ createdAt: "desc" }],
    take: 100,
    select: {
      id: true,
      status: true,
      createdAt: true,
      request: {
        select: {
          id: true,
          status: true,
          date: true,
          timeFrom: true,
          flexible: true,
          customerName: true,
          returnTripId: true,
          serviceType: { select: { name: true } },
          addresses: { orderBy: { position: "asc" }, select: { kind: true, address: true } },
          offers: {
            where: { companyId: company.companyId },
            select: { amount: true, status: true },
          },
        },
      },
    },
  });
  // Prihvaćena ponuda pripada poslovima; ovde se i dalje vidi, ali kao „Prihvaćeno“.
  const rows = recipients
    .filter(
      (r) =>
        archive || r.request.status !== "ACCEPTED" || r.request.offers[0]?.status === "ACCEPTED",
    )
    .sort((a, b) => rank(a.status) - rank(b.status));

  return (
    <div className="grid gap-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Upiti</h1>
        <nav className="flex gap-1 text-sm">
          <Link
            href="/panel/upiti"
            className={cn(
              "rounded-full border px-3 py-1",
              !archive && "border-brand bg-brand text-white",
            )}
          >
            Aktivni
          </Link>
          <Link
            href="/panel/upiti?arhiva=1"
            className={cn(
              "rounded-full border px-3 py-1",
              archive && "border-brand bg-brand text-white",
            )}
          >
            Arhiva
          </Link>
        </nav>
      </div>

      {rows.length === 0 ? (
        <div className="bg-card rounded-xl border p-6 text-center">
          <Inbox className="text-muted-foreground mx-auto size-8" aria-hidden />
          <p className="mt-2">{archive ? "Arhiva je prazna." : "Trenutno nema novih upita."}</p>
          {!archive ? (
            <p className="text-muted-foreground mt-1 text-sm">
              Kad klijent iz vašeg kruga rada pošalje upit, stiže vam email i pojavljuje se ovde.
            </p>
          ) : null}
        </div>
      ) : (
        <ul className="grid gap-3">
          {rows.map((r) => {
            const q = r.request;
            const offer = q.offers[0];
            const b =
              offer?.status === "ACCEPTED"
                ? { text: "Prihvaćeno", tone: "ok" }
                : badge(r.status, q.status);
            const from =
              q.addresses.find((a) => a.kind === "PICKUP")?.address ?? q.addresses[0]?.address;
            const to = q.addresses.findLast((a) => a.kind === "DROPOFF")?.address;
            return (
              <li key={r.id}>
                <Link
                  href={`/panel/upiti/${q.id}`}
                  className={cn(
                    "bg-card hover:border-brand grid gap-1 rounded-xl border p-4 text-sm",
                    r.status === "SENT" && q.status !== "CANCELLED" && "border-brand-accent",
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold">
                      {q.serviceType.name}
                      {q.returnTripId ? (
                        <span className="ml-2 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-800">
                          Prazna tura
                        </span>
                      ) : null}
                    </span>
                    {b ? (
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-xs font-medium",
                          b.tone === "new" && "bg-brand-accent/15 text-brand",
                          b.tone === "ok" && "bg-emerald-100 text-emerald-800",
                          b.tone === "muted" && "bg-muted text-muted-foreground",
                        )}
                      >
                        {b.text}
                      </span>
                    ) : null}
                  </div>
                  <p>
                    {formatDateOnly(q.date)} {q.flexible ? "(fleksibilno)" : `u ${q.timeFrom}`} ·{" "}
                    {q.customerName}
                  </p>
                  <p className="text-muted-foreground truncate">
                    {from}
                    {to ? ` → ${to}` : ""}
                  </p>
                  {offer ? (
                    <p className="text-muted-foreground">Vaša ponuda: {formatRsd(offer.amount)}</p>
                  ) : null}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function rank(status: string): number {
  return status === "SENT" ? 0 : status === "VIEWED" ? 1 : 2;
}
