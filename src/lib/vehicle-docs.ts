/** F10: podsetnici za dokumente vozila (registracija, tehnički, osiguranje…). */

export const DOC_REMINDER_DAYS = [1, 7, 30] as const;

export const DOC_TYPE_LABELS = {
  REGISTRATION: "Registracija",
  INSPECTION: "Tehnički pregled",
  INSURANCE: "Osiguranje",
  OTHER: "Dokument",
} as const;

/** Broj dana između dva datuma u obliku "yyyy-MM-dd" (b − a). */
export function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);
}

/**
 * Koji podsetnik (30, 7 ili 1 dan) treba poslati, ili null.
 * `lastRemindDays` je poslednji poslat; posle obnove dokumenta vraća se na null.
 * Isteklim dokumentima (daysLeft < 0) se ne šalje.
 */
export function docReminderDue(
  daysLeft: number,
  lastRemindDays: number | null,
): (typeof DOC_REMINDER_DAYS)[number] | null {
  if (daysLeft < 0) return null;
  for (const d of DOC_REMINDER_DAYS) {
    if (daysLeft <= d) return lastRemindDays !== null && lastRemindDays <= d ? null : d;
  }
  return null;
}
