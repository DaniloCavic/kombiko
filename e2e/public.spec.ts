import { expect, test } from "@playwright/test";

/** Javne stranice, kontakt forma i PWA fajlovi. */
const PAGES = [
  ["/", /Kombiko|prevoz/i],
  ["/kako-radi", /Kako radi/],
  ["/za-prevoznike", /prevoznik/i],
  ["/cene", /Cene|Paket/i],
  ["/uslovi", /Uslovi korišćenja/],
  ["/privatnost", /Politika privatnosti/],
  ["/prazne-ture", /Prazne ture/],
  ["/kontakt", /Kontakt/],
] as const;

for (const [path, heading] of PAGES) {
  test(`stranica ${path}`, async ({ page }) => {
    const res = await page.goto(path);
    expect(res?.status()).toBe(200);
    await expect(page.locator("h1").first()).toHaveText(heading);
  });
}

test("kontakt forma šalje poruku", async ({ page }) => {
  test.skip(!process.env.ADMIN_EMAIL, "ADMIN_EMAIL nije podešen");
  await page.goto("/kontakt");
  await page.getByRole("button", { name: "Pošalji poruku" }).click();
  await expect(page.getByText("Unesite ime.")).toBeVisible();
  await page.locator("#name").fill("E2E Kontakt");
  await page.locator("#email").fill("e2e@example.com");
  await page.locator("#message").fill("Probna poruka iz automatskog testa.");
  await page.getByRole("button", { name: "Pošalji poruku" }).click();
  await expect(page.getByText(/Hvala! Poruka je poslata/)).toBeVisible();
});

test("PWA: manifest, service worker, offline stranica", async ({ request }) => {
  const manifest = await request.get("/manifest.webmanifest");
  expect(manifest.status()).toBe(200);
  const json = await manifest.json();
  expect(json.start_url).toBe("/panel");
  expect(json.icons.length).toBeGreaterThanOrEqual(3);
  expect((await request.get("/sw.js")).status()).toBe(200);
  expect((await request.get("/offline.html")).status()).toBe(200);
});
