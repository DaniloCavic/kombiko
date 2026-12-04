import "server-only";

import { db } from "@/lib/db";
import { monthRange } from "@/lib/expenses";
import { addDays, fromDateInputValue } from "@/lib/format";
import { weekStart } from "@/lib/jobs";
import { hasFeature } from "@/lib/plans";
import { cashByDriver, percent, vehicleStats } from "@/lib/stats";

const between = (from: string, to: string) => ({
  gte: fromDateInputValue(from),
  lte: fromDateInputValue(to),
});

/** F11: brojke za tekući mesec, gotovina kod vozača, najbliži poslovi, Pro statistika po kombiju. */
export async function dashboardStats(companyId: string, today: string) {
  const month = today.slice(0, 7);
  const range = monthRange(month);
  const monthStart = new Date(`${range.from}T00:00:00+01:00`);
  const week = { from: weekStart(today), to: addDays(weekStart(today), 6) };

  const [
    done,
    expenses,
    offers,
    accepted,
    views,
    phones,
    upcoming,
    weekJobs,
    members,
    vehicles,
    sub,
  ] = await Promise.all([
    db.job.findMany({
      where: { companyId, status: "DONE", date: between(range.from, range.to) },
      select: { vehicleId: true, driverId: true, paidAmount: true, paymentMethod: true },
    }),
    db.expense.findMany({
      where: { companyId, date: between(range.from, range.to) },
      select: { vehicleId: true, amount: true },
    }),
    db.offer.count({ where: { companyId, createdAt: { gte: monthStart } } }),
    db.offer.count({ where: { companyId, createdAt: { gte: monthStart }, status: "ACCEPTED" } }),
    db.contactEvent.count({
      where: { companyId, kind: "PROFILE_VIEW", createdAt: { gte: monthStart } },
    }),
    db.contactEvent.count({
      where: { companyId, kind: "PHONE_REVEAL", createdAt: { gte: monthStart } },
    }),
    db.job.findMany({
      where: {
        companyId,
        status: { in: ["SCHEDULED", "IN_PROGRESS"] },
        date: { gte: fromDateInputValue(today) },
      },
      orderBy: [{ date: "asc" }, { time: "asc" }],
      take: 5,
      select: {
        id: true,
        title: true,
        date: true,
        time: true,
        status: true,
        driver: { select: { user: { select: { name: true } } } },
        vehicle: { select: { name: true } },
      },
    }),
    db.job.findMany({
      where: { companyId, status: "DONE", date: between(week.from, week.to) },
      select: {
        date: true,
        vehicleId: true,
        driverId: true,
        paidAmount: true,
        paymentMethod: true,
      },
    }),
    db.companyMember.findMany({
      where: { companyId },
      select: { id: true, user: { select: { name: true } } },
    }),
    db.vehicle.findMany({ where: { companyId }, select: { id: true, name: true } }),
    db.subscription.findUnique({
      where: { companyId },
      select: { planCode: true, status: true },
    }),
  ]);

  const income = done.reduce((s, j) => s + (j.paidAmount ?? 0), 0);
  const expenseSum = expenses.reduce((s, e) => s + e.amount, 0);
  const name = (id: string) => members.find((m) => m.id === id)?.user.name ?? "Vozač";
  const todayDate = fromDateInputValue(today).getTime();
  const cashToday = cashByDriver(weekJobs.filter((j) => j.date.getTime() === todayDate));
  const cashWeek = cashByDriver(weekJobs);
  const drivers = cashWeek.map((w) => {
    const t = cashToday.find((c) => c.driverId === w.driverId);
    return {
      driverId: w.driverId,
      name: name(w.driverId),
      todayCash: t?.cash ?? 0,
      todayBank: t?.bank ?? 0,
      weekCash: w.cash,
      weekBank: w.bank,
    };
  });
  const advanced = hasFeature(sub, "advanced_stats");

  return {
    month,
    income,
    expenses: expenseSum,
    diff: income - expenseSum,
    jobsDone: done.length,
    offers,
    acceptedPct: percent(accepted, offers),
    views,
    phones,
    upcoming,
    drivers,
    advanced,
    perVehicle: advanced ? vehicleStats(vehicles, done, expenses) : [],
  };
}
