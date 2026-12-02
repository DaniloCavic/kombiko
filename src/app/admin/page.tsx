import type { Metadata } from "next";

import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/permissions";

export const metadata: Metadata = { title: "Pregled", robots: { index: false } };

export default async function AdminHomePage() {
  await requireAdmin();
  const [pending, companies, requests] = await Promise.all([
    db.company.count({ where: { status: "PENDING" } }),
    db.company.count(),
    db.request.count(),
  ]);

  const stats = [
    { label: "Firme na čekanju", value: pending },
    { label: "Ukupno firmi", value: companies },
    { label: "Ukupno upita", value: requests },
  ];

  return (
    <div className="grid gap-6">
      <h1 className="text-2xl font-semibold">Admin pregled</h1>
      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map((stat) => (
          <Card key={stat.label}>
            <CardHeader>
              <CardDescription>{stat.label}</CardDescription>
              <CardTitle className="text-3xl">{stat.value}</CardTitle>
            </CardHeader>
          </Card>
        ))}
      </div>
    </div>
  );
}
