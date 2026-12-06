import { expect, type Page } from "@playwright/test";
import { Pool } from "pg";

export const DEMO_PASSWORD = process.env.DEMO_PASSWORD || "demo12345";

let pool: Pool | null = null;
/** Direktan pristup lokalnoj bazi (priprema podataka i provere). */
export function sql<T extends Record<string, unknown> = Record<string, unknown>>(
  text: string,
  params: unknown[] = [],
): Promise<T[]> {
  pool ??= new Pool({ connectionString: process.env.DATABASE_URL, max: 2 });
  return pool.query(text, params).then((r) => r.rows as T[]);
}
export async function closeDb() {
  await pool?.end();
  pool = null;
}

/** Datum za n dana od danas (YYYY-MM-DD). */
export const day = (n: number) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);

/** Jedinstven broj telefona za test (da limiti po broju ne smetaju). */
export const testPhone = () => "06" + String(Date.now()).slice(-8, -1);

/** Geokodiranje (Photon) se zamenjuje poznatim tačkama – testovi ne zavise od interneta. */
const PLACES: Record<string, { label: string; lat: number; lng: number }> = {
  "novi sad": { label: "Novi Sad, Srbija", lat: 45.2671, lng: 19.8335 },
  beograd: { label: "Beograd, Srbija", lat: 44.8125, lng: 20.4612 },
  futoška: { label: "Futoška 10, Novi Sad", lat: 45.2505, lng: 19.8265 },
  bulevar: { label: "Bulevar kralja Aleksandra 100, Beograd", lat: 44.8001, lng: 20.4811 },
  zmaj: { label: "Zmaj Jovina 5, Novi Sad", lat: 45.2556, lng: 19.8449 },
};
export async function mockGeo(page: Page) {
  await page.route("**/api/geo/search**", (route) => {
    const q = (new URL(route.request().url()).searchParams.get("q") || "").toLowerCase();
    const hit = Object.entries(PLACES).find(([k]) => q.includes(k.slice(0, 6)));
    return route.fulfill({ json: { results: hit ? [hit[1]] : [] } });
  });
}

/** Unese tekst u polje sa predlozima adrese i izabere prvi predlog. */
export async function pickPlace(page: Page, selector: string, text: string) {
  await page.locator(selector).fill(text);
  const option = page.locator('[role="option"]').first();
  await option.waitFor();
  await option.dispatchEvent("mousedown");
}

export async function login(page: Page, email: string, password = DEMO_PASSWORD) {
  await page.goto("/prijava");
  await page.locator("#email").fill(email);
  await page.locator("#password").fill(password);
  await page.getByRole("button", { name: /Prijavi/ }).click();
  await expect(page).toHaveURL(/\/(panel|admin|vozac|moj-nalog)/, { timeout: 30_000 });
}

/** Klijent popunjava formu upita (koraci 1–5) i stiže do poslednjeg koraka. */
export async function fillRequestForm(
  page: Page,
  opts: { city: string; date: string; from: string; to: string; email: string; name?: string },
) {
  await page.locator("label").filter({ hasText: "Prevoz nameštaja" }).first().click();
  if (await page.locator("#cityId").isVisible()) {
    await page.locator("#cityId").selectOption({ label: opts.city });
  }
  await page.locator("#date").fill(opts.date);
  await page.locator("#timeFrom").selectOption("10:00");
  await page.getByRole("button", { name: "Dalje" }).click();
  await pickPlace(page, "#address-0", opts.from);
  await pickPlace(page, "#address-1", opts.to);
  await page.getByRole("button", { name: "Dalje" }).click();
  await page.getByRole("button", { name: /\+ Ormar/ }).click();
  await page.getByRole("button", { name: "Dalje" }).click();
  await page.getByRole("button", { name: "Dalje" }).click();
  await page.locator("#customerName").fill(opts.name ?? "Ana Test");
  await page.locator("#customerPhone").fill(testPhone());
  await page.locator("#customerEmail").fill(opts.email);
  await page.locator('input[name="consent"]').check();
  await page.getByRole("button", { name: "Dalje" }).click();
}
