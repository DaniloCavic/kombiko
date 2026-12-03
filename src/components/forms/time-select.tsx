import type { ComponentProps } from "react";

import { timeOptions } from "@/lib/time-options";

import { NativeSelect } from "./controls";

/** Izbor vremena iz liste – uvek 24 časa („08:00“), bez obzira na jezik telefona ili računara. */
export function TimeSelect({
  from = "00:00",
  to = "23:30",
  placeholder,
  ...props
}: Omit<ComponentProps<"select">, "children"> & {
  from?: string;
  to?: string;
  placeholder?: string;
}) {
  return (
    <NativeSelect {...props}>
      {placeholder !== undefined ? <option value="">{placeholder}</option> : null}
      {timeOptions(from, to).map((t) => (
        <option key={t} value={t}>
          {t}
        </option>
      ))}
    </NativeSelect>
  );
}
