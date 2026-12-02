/** Radno vreme firme. U bazi: { mon: ["08:00","20:00"] | null, … } (Company.workingHours). */

export const WEEKDAYS = [
  { key: "mon", label: "Ponedeljak", short: "Pon" },
  { key: "tue", label: "Utorak", short: "Uto" },
  { key: "wed", label: "Sreda", short: "Sre" },
  { key: "thu", label: "Četvrtak", short: "Čet" },
  { key: "fri", label: "Petak", short: "Pet" },
  { key: "sat", label: "Subota", short: "Sub" },
  { key: "sun", label: "Nedelja", short: "Ned" },
] as const;

export type WeekdayKey = (typeof WEEKDAYS)[number]["key"];
export type DayHours = { open: boolean; from: string; to: string };
export type WorkingHoursForm = Record<WeekdayKey, DayHours>;
export type WorkingHoursJson = Partial<Record<WeekdayKey, [string, string] | null>>;

export const DEFAULT_WORKING_HOURS: WorkingHoursForm = {
  mon: { open: true, from: "08:00", to: "20:00" },
  tue: { open: true, from: "08:00", to: "20:00" },
  wed: { open: true, from: "08:00", to: "20:00" },
  thu: { open: true, from: "08:00", to: "20:00" },
  fri: { open: true, from: "08:00", to: "20:00" },
  sat: { open: true, from: "09:00", to: "15:00" },
  sun: { open: false, from: "09:00", to: "15:00" },
};

export function hoursToJson(form: WorkingHoursForm): WorkingHoursJson {
  return Object.fromEntries(
    WEEKDAYS.map(({ key }) => [key, form[key].open ? [form[key].from, form[key].to] : null]),
  ) as WorkingHoursJson;
}

export function hoursFromJson(json: unknown): WorkingHoursForm {
  const src = (json && typeof json === "object" ? json : {}) as Record<string, unknown>;
  return Object.fromEntries(
    WEEKDAYS.map(({ key }) => {
      const v = src[key];
      if (Array.isArray(v) && typeof v[0] === "string" && typeof v[1] === "string") {
        return [key, { open: true, from: v[0], to: v[1] }];
      }
      if (key in src) return [key, { ...DEFAULT_WORKING_HOURS[key], open: false }];
      return [key, DEFAULT_WORKING_HOURS[key]];
    }),
  ) as WorkingHoursForm;
}

/** Sažetak za javni profil: [{ label: "Pon–Pet", value: "08:00–20:00" }, …]. */
export function summarizeHours(json: unknown): { label: string; value: string }[] {
  const form = hoursFromJson(json);
  const rows: { label: string; value: string }[] = [];
  let i = 0;
  while (i < WEEKDAYS.length) {
    const day = form[WEEKDAYS[i].key];
    const value = day.open ? `${day.from}–${day.to}` : "Ne radi";
    let j = i;
    while (j + 1 < WEEKDAYS.length) {
      const next = form[WEEKDAYS[j + 1].key];
      const nextValue = next.open ? `${next.from}–${next.to}` : "Ne radi";
      if (nextValue !== value) break;
      j++;
    }
    const label = i === j ? WEEKDAYS[i].short : `${WEEKDAYS[i].short}–${WEEKDAYS[j].short}`;
    rows.push({ label, value });
    i = j + 1;
  }
  return rows;
}
