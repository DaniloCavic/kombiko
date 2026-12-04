/**
 * Uplata po predračunu: poziv na broj (model 97) i IPS QR tekst (NBS standard za „IPS skeniraj“).
 * Čiste funkcije – testovi u payments.test.ts.
 */

/** Kontrolni broj po modelu 97 (ISO 7064, MOD 97-10): 98 − (osnova × 100 mod 97). */
export function model97Control(base: string): string {
  const digits = base.replace(/\D/g, "");
  if (!digits) throw new Error("Poziv na broj mora imati cifre.");
  let rest = 0;
  for (const ch of `${digits}00`) rest = (rest * 10 + Number(ch)) % 97;
  return String(98 - rest).padStart(2, "0");
}

/** Poziv na broj iz broja dokumenta: „PR-2026-0001“ → „4120260001“ (kontrola + osnova). */
export function referenceFromNumber(documentNumber: string): string {
  const base = documentNumber.replace(/\D/g, "");
  return `${model97Control(base)}${base}`;
}

/** Tekući račun u 18 cifara (banka 3 + broj 13 + kontrola 2): „160-123-45“ → „160000000000012345“. */
export function normalizeAccount(account: string): string | null {
  const parts = account.trim().split("-");
  if (parts.length === 3 && parts.every((p) => /^\d+$/.test(p))) {
    const [bank, middle, control] = parts;
    if (bank.length !== 3 || control.length !== 2 || middle.length > 13) return null;
    return `${bank}${middle.padStart(13, "0")}${control}`;
  }
  const digits = account.replace(/\D/g, "");
  return digits.length === 18 ? digits : null;
}

/** „3200“ → „RSD3200,00“ */
function ipsAmount(amountRsd: number): string {
  return `RSD${Math.round(amountRsd)},00`;
}

const clip = (s: string, n: number) =>
  s.replace(/\|/g, " ").replace(/\s+/g, " ").trim().slice(0, n);

/**
 * IPS QR tekst za nalog za uplatu (NBS: K:PR|V:01|C:1|R|N|I|SF|S|RO).
 * SF 221 = promet robe i usluga – međufazna potrošnja. Vraća null ako račun nije ispravan.
 */
export function ipsQrPayload(input: {
  account: string;
  recipient: string;
  amountRsd: number;
  purpose: string;
  reference: string;
  paymentCode?: string;
}): string | null {
  const account = normalizeAccount(input.account);
  if (!account) return null;
  return [
    "K:PR",
    "V:01",
    "C:1",
    `R:${account}`,
    `N:${clip(input.recipient, 70)}`,
    `I:${ipsAmount(input.amountRsd)}`,
    `SF:${input.paymentCode ?? "221"}`,
    `S:${clip(input.purpose, 35)}`,
    `RO:97${input.reference.replace(/\D/g, "")}`,
  ].join("|");
}
