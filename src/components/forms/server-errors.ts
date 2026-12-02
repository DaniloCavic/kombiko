import type { FieldValues, Path, UseFormSetError } from "react-hook-form";

import type { ActionResult } from "@/server/actions/types";

/** Greške sa servera (Zod) se prikazuju uz polja; vraća opštu poruku ili null. */
export function applyServerErrors<T extends FieldValues>(
  result: ActionResult<unknown>,
  setError: UseFormSetError<T>,
): string | null {
  if (result.ok) return null;
  for (const [path, message] of Object.entries(result.fieldErrors ?? {})) {
    setError(path as Path<T>, { type: "server", message });
  }
  return result.error;
}
