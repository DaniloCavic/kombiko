"use client";

import type { WorkingHoursForm } from "@/lib/working-hours";
import { WEEKDAYS } from "@/lib/working-hours";

import { Input } from "@/components/ui/input";

export function WorkingHoursField({
  value,
  onChange,
  errors,
}: {
  value: WorkingHoursForm;
  onChange: (v: WorkingHoursForm) => void;
  errors?: Record<string, string>;
}) {
  return (
    <div className="grid gap-1">
      {WEEKDAYS.map(({ key, label }) => {
        const day = value[key];
        const set = (patch: Partial<typeof day>) =>
          onChange({ ...value, [key]: { ...day, ...patch } });
        const err = errors?.[`workingHours.${key}.to`] ?? errors?.[`workingHours.${key}.from`];
        return (
          <div
            key={key}
            className="grid grid-cols-[6.5rem_1fr] items-center gap-2 py-1 sm:grid-cols-[8rem_1fr]"
          >
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                className="size-4 accent-[var(--brand)]"
                checked={day.open}
                onChange={(e) => set({ open: e.target.checked })}
              />
              {label}
            </label>
            {day.open ? (
              <div className="flex items-center gap-2">
                <Input
                  type="time"
                  value={day.from}
                  onChange={(e) => set({ from: e.target.value })}
                  className="h-9 w-28"
                  aria-label={`${label} od`}
                />
                <span className="text-muted-foreground">–</span>
                <Input
                  type="time"
                  value={day.to}
                  onChange={(e) => set({ to: e.target.value })}
                  className="h-9 w-28"
                  aria-label={`${label} do`}
                />
              </div>
            ) : (
              <span className="text-muted-foreground text-sm">Ne radi</span>
            )}
            {err ? <p className="text-destructive col-span-2 text-sm">{err}</p> : null}
          </div>
        );
      })}
    </div>
  );
}
