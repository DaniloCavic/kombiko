import type { JobCardData } from "@/components/jobs/job-card";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { fromDateInputValue } from "@/lib/format";
import { DRIVING_MEMBER } from "@/lib/permissions";
import { nextDriverStep } from "@/lib/job-progress";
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
  arrivedAt: true,
  loadedAt: true,
  vehicleId: true,
  driverId: true,
  customer: { select: { name: true, phone: true } },
  vehicle: { select: { name: true, plate: true } },
  driver: { select: { user: { select: { name: true } } } },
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
    driverName: row.driver?.user.name ?? null,
    nextStep: nextDriverStep({
      status: row.status as JobStatusKey,
      arrivedAt: row.arrivedAt,
      loadedAt: row.loadedAt,
    }),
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

/** Kombiji (aktivni) i vozači (aktivni) za izbor u planu posla; uz već dodeljene. */
export async function planOptions(
  companyId: string,
  current?: { vehicleId?: string | null; driverId?: string | null },
) {
  const [vehicles, drivers] = await Promise.all([
    db.vehicle.findMany({
      where: { companyId, OR: [{ isActive: true }, { id: current?.vehicleId ?? "" }] },
      orderBy: { createdAt: "asc" },
      select: { id: true, name: true, plate: true },
    }),
    db.companyMember.findMany({
      where: {
        companyId,
        OR: [{ isActive: true, ...DRIVING_MEMBER }, { id: current?.driverId ?? "" }],
      },
      orderBy: { createdAt: "asc" },
      select: { id: true, role: true, user: { select: { name: true } } },
    }),
  ]);
  return {
    vehicles: vehicles.map((v) => ({
      id: v.id,
      name: v.plate ? `${v.name} · ${v.plate}` : v.name,
    })),
    drivers: drivers.map((d) => ({
      id: d.id,
      name:
        d.role === "DRIVER"
          ? d.user.name
          : `${d.user.name} (${d.role === "OWNER" ? "vlasnik" : "dispečer"})`,
    })),
  };
}

/** Poslovi dodeljeni vozaču u rasponu datuma (bez otkazanih), po danu i vremenu. */
export async function driverJobsBetween(
  companyId: string,
  driverMemberId: string,
  from: string,
  to: string | null,
) {
  const rows = await loadRows({
    companyId,
    driverId: driverMemberId,
    status: { not: "CANCELLED" },
    date: { gte: fromDateInputValue(from), ...(to ? { lte: fromDateInputValue(to) } : {}) },
  });
  return sortDayJobs(rows.map(toJobCard)).sort((a, b) => a.date.getTime() - b.date.getTime());
}

/**
 * Razduženje za dan: koliko je vozač naplatio gotovinom, koliko je uplaćeno na račun
 * (klijent plaća direktno firmi ili vozaču, Kombiko u tome ne učestvuje) i koliko drugo.
 */
export async function driverDaySettlement(companyId: string, driverMemberId: string, day: string) {
  const rows = await db.job.groupBy({
    by: ["paymentMethod"],
    where: {
      companyId,
      driverId: driverMemberId,
      status: "DONE",
      date: fromDateInputValue(day),
    },
    _sum: { paidAmount: true },
    _count: true,
  });
  const sum = (m: string) => rows.find((r) => r.paymentMethod === m)?._sum.paidAmount ?? 0;
  return {
    cash: sum("CASH"),
    bank: sum("BANK_TRANSFER"),
    other: sum("OTHER") + (rows.find((r) => r.paymentMethod === null)?._sum.paidAmount ?? 0),
    jobs: rows.reduce((n, r) => n + r._count, 0),
  };
}
