/** Registarske tablice: „BG 123-AB“, „bg123ab“ i „BG-123-AB“ su iste tablice (isti ključ). */

const SEPARATORS = /[\s./_·-]/g;

/** Ključ za jedinstvenost: bez razmaka, crtica i tačaka, velikim slovima; null ako nije ispravno. */
export function plateKey(raw: string): string | null {
  const key = raw.replace(SEPARATORS, "").toUpperCase();
  if (!/^[\p{L}\p{N}]{4,10}$/u.test(key)) return null;
  if (!/\p{L}/u.test(key) || !/\p{N}/u.test(key)) return null;
  return key;
}

/** Tablice za prikaz: velika slova, jedan razmak između delova. */
export function formatPlate(raw: string): string {
  return raw.trim().replace(/\s+/g, " ").toUpperCase();
}
