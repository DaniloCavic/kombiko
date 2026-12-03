import { createElement } from "react";

import { db } from "@/lib/db";
import { fromDateInputValue } from "@/lib/format";
import { weekdayName } from "@/lib/jobs";
import { DayPlan } from "@/lib/pdf/day-plan";
import { pdfResponse } from "@/lib/pdf/render";
import { getActiveCompany, getCurrentUser } from "@/lib/permissions";
import { jobsBetween } from "@/server/queries/jobs";

export const dynamic = "force-dynamic";

/** Plan dana (PDF) za aktivnu firmu: ?datum=yyyy-mm-dd&vozilo=id */
export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  const { active } = await getActiveCompany(user);
  if (!active) return new Response("Not found", { status: 404 });

  const url = new URL(req.url);
  const date = url.searchParams.get("datum") ?? "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return new Response("Bad request", { status: 400 });
  const vehicleParam = url.searchParams.get("vozilo");
  const vehicle = vehicleParam
    ? await db.vehicle.findFirst({
        where: { id: vehicleParam, companyId: active.companyId },
        select: { id: true, name: true },
      })
    : null;
  if (vehicleParam && !vehicle) return new Response("Not found", { status: 404 });

  const jobs = (await jobsBetween(active.companyId, date, date, vehicle?.id)).filter(
    (j) => j.status !== "CANCELLED",
  );
  return pdfResponse(
    createElement(DayPlan, {
      company: active.companyName,
      date: fromDateInputValue(date),
      weekday: weekdayName(date),
      vehicle: vehicle?.name ?? null,
      jobs: jobs.map((j) => ({
        time: j.time,
        title: j.title,
        customer: j.customer,
        vehicle: j.vehicle?.name ?? null,
        addresses: j.addresses,
        agreedAmount: j.agreedAmount,
        note: j.note,
      })),
    }),
    `plan-${date}.pdf`,
  );
}
