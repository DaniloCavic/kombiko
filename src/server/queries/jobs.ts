import type { JobCardData } from "@/components/jobs/job-card";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { fromDateInputValue } from "@/lib/format";
import { jobAddresses, type JobStatusKey, sortDayJobs } from "@/lib/jobs";

export const jobCardSelect = {
  id: true,
  title: true,
  date: true,
  time: true,
  status: true,
  agreedAmount: true,
  paidAmount: true,
  cancelReason: true,
  note: true,
  addresses: true,
  createdAt: true,
  vehicleId: true,
  customer: { select: { name: true, phone: true } },
  vehicle: { select: { name: true } },
  request: {
    select: {
      addresses: { orderBy: { position: "asc" as const }, select: { kind: true, address: true } },
    },
  },
} as const;

type Row = Awaited<ReturnType<typeof loadRows>>[number];

function loadRows(where: Prisma.JobWhereInput) {
  return db.job.findMany({
    where,
    select: jobCardSelect,
    orderBy: [{ date: "asc" }, { createdAt: "asc" }],
  });
}

export function toJobCard(
  row: Row,
): JobCardData & { date: Date; createdAt: Date; vehicleId: string | null } {
  return {
    id: row.id,
    title: row.title,
    date: row.date,
    createdAt: row.createdAt,
    vehicleId: row.vehicleId,
    time: row.time,
    status: row.status as JobStatusKey,
    agreedAmount: row.agreedAmount,
    paidAmount: row.paidAmount,
    cancelReason: row.cancelReason,
    note: row.note,
    addresses: jobAddresses(row),
    customer: row.customer,
    vehicle: row.vehicle,
  };
}

/** Poslovi firme u rasponu datuma (uključivo), po danu i vremenu. */
export async function jobsBetween(companyId: string, from: string, to: string, vehicleId?: string) {
  const rows = await loadRows({
    companyId,
    date: { gte: fromDateInputValue(from), lte: fromDateInputValue(to) },
    ...(vehicleId ? { vehicleId } : {}),
  });
  return sortDayJobs(rows.map(toJobCard)).sort((a, b) => a.date.getTime() - b.date.getTime());
}
