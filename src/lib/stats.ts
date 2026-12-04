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

export type DriverCash = { driverId: string; cash: number; bank: number; other: number; jobs: number };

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
