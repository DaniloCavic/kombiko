import "server-only";

import { db } from "@/lib/db";

/** Podešavanje iz tabele Setting (admin ih menja), sa podrazumevanom vrednošću. */
export async function getSetting<T>(key: string, fallback: T): Promise<T> {
  const row = await db.setting.findUnique({ where: { key } });
  return row ? (row.value as T) : fallback;
}
