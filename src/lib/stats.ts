/** Kontrolna tabla (F11): statistika po kombiju, gotovina kod vozača i CSV izvoz. Čiste funkcije. */

export type StatJob = {
  vehicleId: string | null;
  driverId: string | null;
  paidAmount: number | null;
  paymentMethod: string | null;
};
export type StatExpense = { vehicleId: string | null; amount: number };

export type VehicleStat = {
  vehicleId: string | null;
  name: string;
  jobs: number;
  income: number;
  expenses: number;
  diff: number;
};

/** Prihod, troškovi i broj poslova po kombiju; poslovi i troškovi bez kombija idu u „Bez kombija“. */
export function vehicleStats(
  vehicles: { id: string; name: string }[],
  jobs: StatJob[],
  expenses: StatExpense[],
): VehicleStat[] {
  const rows = new Map<string | null, VehicleStat>();
  const row = (id: string | null) => {
    let r = rows.get(id);
    if (!r) {
      r = {
        vehicleId: id,
        name: vehicles.find((v) => v.id === id)?.name ?? "Bez kombija",
        jobs: 0,
        income: 0,
        expenses: 0,
        diff: 0,
      };
      rows.set(id, r);
    }
    return r;
  };
  for (const v of vehicles) row(v.id);
  for (const j of jobs) {
    const r = row(j.vehicleId);
    r.jobs += 1;
    r.income += j.paidAmount ?? 0;
  }
  for (const e of expenses) row(e.vehicleId).expenses += e.amount;
  return [...rows.values()]
    .map((r) => ({ ...r, diff: r.income - r.expenses }))
    .filter((r) => r.vehicleId !== null || r.jobs > 0 || r.expenses > 0);
}

export type DriverCash = {
  driverId: string;
  cash: number;
  bank: number;
  other: number;
  jobs: number;
};

/** Koliko je koji vozač naplatio (gotovina kod njega / na račun) – za razduženje. */
export function cashByDriver(jobs: StatJob[]): DriverCash[] {
  const map = new Map<string, DriverCash>();
  for (const j of jobs) {
    if (!j.driverId) continue;
    const r = map.get(j.driverId) ?? { driverId: j.driverId, cash: 0, bank: 0, other: 0, jobs: 0 };
    const amount = j.paidAmount ?? 0;
    if (j.paymentMethod === "CASH") r.cash += amount;
    else if (j.paymentMethod === "BANK_TRANSFER") r.bank += amount;
    else r.other += amount;
    r.jobs += 1;
    map.set(j.driverId, r);
  }
  return [...map.values()].sort((a, b) => b.cash - a.cash);
}

/** Procenat (0–100, ceo broj) ili null kad nema osnove. */
export function percent(part: number, whole: number): number | null {
  return whole > 0 ? Math.round((part / whole) * 100) : null;
}

/**
 * CSV za Excel na srpskom: separator „;“, UTF-8 sa BOM-om (da č, ć, š, ž, đ rade), CRLF.
 * Polja sa ; " ili novim redom idu pod navodnike.
 */
export function toCsv(header: string[], rows: (string | number | null | undefined)[][]): string {
  const cell = (v: string | number | null | undefined) => {
    const s = v === null || v === undefined ? "" : String(v);
    return /[;"\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return "﻿" + [header, ...rows].map((r) => r.map(cell).join(";")).join("\r\n") + "\r\n";
}

/** Broj događaja po danu za poslednjih `days` dana (do `today` uključeno), datumi „yyyy-mm-dd“. */
export function dailyCounts(
  dates: string[],
  today: string,
  days: number,
): { day: string; count: number }[] {
  const out: { day: string; count: number }[] = [];
  const base = new Date(`${today}T12:00:00Z`);
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(base);
    d.setUTCDate(d.getUTCDate() - i);
    const day = d.toISOString().slice(0, 10);
    out.push({ day, count: dates.filter((x) => x === day).length });
  }
  return out;
}

/** Prosek minuta između para trenutaka (npr. upit → prva ponuda); null kad nema parova. */
export function averageMinutes(pairs: { from: Date; to: Date }[]): number | null {
  if (pairs.length === 0) return null;
  const total = pairs.reduce((s, p) => s + (p.to.getTime() - p.from.getTime()), 0);
  return Math.round(total / pairs.length / 60_000);
}

/** 95 → „1 h 35 min“, 30 → „30 min“, 1500 → „1 dan 1 h“. */
export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const days = Math.floor(minutes / 1440);
  const h = Math.floor((minutes % 1440) / 60);
  const m = minutes % 60;
  if (days > 0) return `${days} ${days === 1 ? "dan" : "dana"}${h ? ` ${h} h` : ""}`;
  return `${h} h${m ? ` ${m} min` : ""}`;
}
