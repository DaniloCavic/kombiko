import { Users } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { db } from "@/lib/db";
import { formatDateOnly, formatRsd, plural } from "@/lib/format";
import { requireActiveCompany } from "@/lib/permissions";

export const metadata: Metadata = { title: "Klijenti" };

/** F8: klijenti nastaju sami iz poslova (spajanje po telefonu). */
export default async function CustomersPage({ searchParams }: PageProps<"/panel/klijenti">) {
  const { company } = await requireActiveCompany("/panel/klijenti");
  const { q: raw } = await searchParams;
  const q = typeof raw === "string" ? raw.trim().slice(0, 50) : "";
  const digits = q.replace(/\D/g, "");

  const customers = await db.customer.findMany({
    where: {
      companyId: company.companyId,
      ...(q
        ? {
            OR: [
              { name: { contains: q, mode: "insensitive" as const } },
              ...(digits.length >= 3 ? [{ phone: { contains: digits.replace(/^0/, "") } }] : []),
            ],
          }
        : {}),
    },
    orderBy: { updatedAt: "desc" },
    take: 300,
    select: {
      id: true,
      name: true,
      phone: true,
      jobs: { select: { status: true, paidAmount: true, date: true } },
    },
  });

  return (
    <div className="grid gap-4">
      <h1 className="text-2xl font-semibold">Klijenti</h1>
      <form method="get" className="flex gap-2">
        <Input
          name="q"
          defaultValue={q}
          placeholder="Ime ili telefon"
          aria-label="Pretraga klijenata"
        />
        <Button type="submit" variant="outline">
          Traži
        </Button>
      </form>

      {customers.length === 0 ? (
        <div className="bg-card rounded-xl border p-6 text-center">
          <Users className="text-muted-foreground mx-auto size-8" aria-hidden />
          <p className="mt-2">{q ? "Nema klijenata za ovu pretragu." : "Još nema klijenata."}</p>
          {!q ? (
            <p className="text-muted-foreground mt-1 text-sm">
              Klijent se dodaje sam kad prihvati Vašu ponudu ili kad dodate posao.
            </p>
          ) : null}
        </div>
      ) : (
        <ul className="grid gap-2">
          {customers.map((c) => {
            const done = c.jobs.filter((j) => j.status === "DONE");
            const total = done.reduce((s, j) => s + (j.paidAmount ?? 0), 0);
            const last = c.jobs.map((j) => j.date).sort((a, b) => b.getTime() - a.getTime())[0];
            return (
              <li key={c.id}>
                <Link
                  href={`/panel/klijenti/${c.id}`}
                  className="bg-card hover:border-brand grid gap-0.5 rounded-xl border p-3 text-sm"
                >
                  <span className="font-semibold">{c.name}</span>
                  <span className="text-muted-foreground">
                    {[
                      c.phone,
                      `${c.jobs.length} ${plural(c.jobs.length, ["posao", "posla", "poslova"])}`,
                      total ? `naplaćeno ${formatRsd(total)}` : null,
                      last ? `poslednji ${formatDateOnly(last)}` : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
