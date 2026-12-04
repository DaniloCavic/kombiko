/** Troškovi firme (F9): kategorije, mesec i zbirovi. Čiste funkcije, testovi u expenses.test.ts. */

export const EXPENSE_CATEGORIES = [
  { key: "FUEL", label: "Gorivo" },
  { key: "SALARY", label: "Plate" },
  { key: "SERVICE", label: "Servis i delovi" },
  { key: "TIRES", label: "Gume" },
  { key: "REGISTRATION", label: "Registracija" },
  { key: "INSURANCE", label: "Osiguranje" },
  { key: "TOLL", label: "Putarina" },
  { key: "PARKING", label: "Parking" },
  { key: "OTHER", label: "Ostalo" },
] as const;

export type ExpenseCategoryKey = (typeof EXPENSE_CATEGORIES)[number]["key"];

export const EXPENSE_CATEGORY_KEYS = EXPENSE_CATEGORIES.map((c) => c.key) as [
  ExpenseCategoryKey,
  ...ExpenseCategoryKey[],
];

export function expenseCategoryLabel(key: string): string {
  return EXPENSE_CATEGORIES.find((c) => c.key === key)?.label ?? "Ostalo";
}

/** „2026-12“ → prvi i poslednji dan meseca („2026-12-01“, „2026-12-31“). */
export function monthRange(month: string): { from: string; to: string } {
  const [y, m] = month.split("-").map(Number);
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const mm = String(m).padStart(2, "0");
  return { from: `${y}-${mm}-01`, to: `${y}-${mm}-${String(last).padStart(2, "0")}` };
}

/** Ispravan mesec „yyyy-mm“ ili null. */
export function parseMonth(value: string | undefined | null): string | null {
  if (!value || !/^\d{4}-(0[1-9]|1[0-2])$/.test(value)) return null;
  return value;
}

/** „2026-12“ ± n meseci. */
export function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

const MONTHS = [
  "januar",
  "februar",
  "mart",
  "april",
  "maj",
  "jun",
  "jul",
  "avgust",
  "septembar",
  "oktobar",
  "novembar",
  "decembar",
];

/** „2026-12“ → „decembar 2026.“ */
export function monthLabel(month: string): string {
  const [y, m] = month.split("-").map(Number);
  return `${MONTHS[m - 1]} ${y}.`;
}

/** Zbir po kategoriji, sortiran od najvećeg. */
export function totalsByCategory(
  rows: { category: string; amount: number }[],
): { category: string; label: string; amount: number }[] {
  const map = new Map<string, number>();
  for (const r of rows) map.set(r.category, (map.get(r.category) ?? 0) + r.amount);
  return [...map.entries()]
    .map(([category, amount]) => ({ category, label: expenseCategoryLabel(category), amount }))
    .sort((a, b) => b.amount - a.amount);
}

/** Plus ili minus firme: prihod (naplaćeno) − troškovi. */
export function profit(income: number, expenses: number): number {
  return income - expenses;
}
