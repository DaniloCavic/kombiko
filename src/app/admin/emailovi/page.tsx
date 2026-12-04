import type { Metadata } from "next";
import Link from "next/link";

import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { requireAdmin } from "@/lib/permissions";
import { cn } from "@/lib/utils";

const timeFmt = new Intl.DateTimeFormat("sr-Latn-RS", {
  timeZone: "Europe/Belgrade",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

function dayAgo() {
  return new Date(Date.now() - 24 * 3600 * 1000);
}

export const metadata: Metadata = { title: "Emailovi", robots: { index: false } };

/** Dnevnik poslatih emailova (NotificationLog): status i greška od Resend-a, za proveru isporuke. */
export default async function AdminEmailsPage({ searchParams }: PageProps<"/admin/emailovi">) {
  await requireAdmin();
  const { status, za } = await searchParams;
  const failedOnly = status === "greske";
  const to = typeof za === "string" && za.trim() ? za.trim().toLowerCase() : null;

  const [logs, failed24h] = await Promise.all([
    db.notificationLog.findMany({
      where: {
        ...(failedOnly ? { status: "FAILED" } : {}),
        ...(to ? { to: { contains: to, mode: "insensitive" } } : {}),
      },
      orderBy: { sentAt: "desc" },
      take: 100,
    }),
    db.notificationLog.count({
      where: { status: "FAILED", sentAt: { gte: dayAgo() } },
    }),
  ]);
  const emailConfigured = Boolean(process.env.RESEND_API_KEY);

  return (
    <div className="grid gap-4">
      <h1 className="text-2xl font-semibold">Emailovi</h1>
      {!emailConfigured ? (
        <p className="rounded-lg bg-amber-100 p-3 text-sm text-amber-900">
          RESEND_API_KEY nije postavljen – emailovi se ne šalju, samo se upisuju ovde.
        </p>
      ) : null}
      <p className="text-muted-foreground text-sm">
        Poslednjih 100 emailova. Neuspelih u poslednja 24 h: <b>{failed24h}</b>. „Poslato“ znači da
        je Resend primio email; ako ga primalac ne vidi, neka proveri Spam i Promocije.
      </p>
      <form className="flex flex-wrap gap-2" action="/admin/emailovi">
        <input
          name="za"
          defaultValue={to ?? ""}
          placeholder="Pretraga po adresi"
          className="bg-card min-w-0 flex-1 rounded-md border px-3 py-1.5 text-sm"
        />
        {failedOnly ? <input type="hidden" name="status" value="greske" /> : null}
        <button className="bg-brand rounded-md px-3 py-1.5 text-sm text-white">Traži</button>
        <Link
          href={failedOnly ? "/admin/emailovi" : "/admin/emailovi?status=greske"}
          className="bg-card rounded-md border px-3 py-1.5 text-sm"
        >
          {failedOnly ? "Svi" : "Samo greške"}
        </Link>
      </form>
      {logs.length === 0 ? (
        <p className="text-muted-foreground">Nema emailova.</p>
      ) : (
        <ul className="grid gap-2">
          {logs.map((l) => (
            <li key={l.id} className="bg-card grid gap-1 rounded-lg border p-3 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-medium break-all">{l.to}</span>
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-xs",
                    l.status === "SENT"
                      ? "bg-emerald-100 text-emerald-900"
                      : "bg-red-100 text-red-900",
                  )}
                >
                  {l.status === "SENT" ? "Poslato" : "Greška"}
                </span>
              </div>
              <p className="text-muted-foreground">
                {l.template} · {formatDate(l.sentAt)} u {timeFmt.format(l.sentAt)}
              </p>
              {l.error ? <p className="break-all text-red-700">{l.error}</p> : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
