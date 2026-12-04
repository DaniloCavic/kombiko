import { expect, test } from "@playwright/test";

import { closeDb, day, fillRequestForm, login, mockGeo, pickPlace, sql } from "./helpers";

/** Sprint 6: firma objavi praznu turu → klijent je nađe i pošalje upit → prihvati → tura je rezervisana. */
test.afterAll(closeDb);

test("prazna tura od objave do rezervacije", async ({ browser }) => {
  const stamp = Date.now();
  const email = `e2e-tura-${stamp}@example.com`;
  const price = String(6000 + (stamp % 900));
  const priceText = `${price.slice(0, 1)}.${price.slice(1)} din`;
  const when = day(9);

  // 1) Firma (NS Kombi prevoz) objavljuje turu Novi Sad → Beograd
  const owner = await (await browser.newContext()).newPage();
  await mockGeo(owner);
  await login(owner, "vlasnik4@demo.kombiko.rs");
  await owner.goto("/panel/ture/nova");
  await pickPlace(owner, "#trip-from", "Novi Sad");
  await pickPlace(owner, "#trip-to", "Beograd");
  await owner.locator("#departFrom").fill(when);
  await owner.locator("#departTo").fill(when);
  await owner.locator("#fixedPrice").fill(price);
  await owner.getByRole("button", { name: "Objavi turu" }).click();
  await expect(owner).toHaveURL(/\/panel\/ture$/);
  await expect(owner.getByText(priceText).first()).toBeVisible();

  // 2) Javna pretraga i SEO stranica relacije
  const client = await (await browser.newContext()).newPage();
  await mockGeo(client);
  await client.goto(`/prazne-ture?od=Novi+Sad&do=Beograd&datum=${when}`);
  await expect(client.getByText(priceText).first()).toBeVisible();
  const seo = await client.request.get("/prazne-ture/novi-sad/beograd");
  expect(seo.status()).toBe(200);

  // 3) Običan upit: forma predlaže turu, klijent bira „Samo ovoj turi“
  await client.goto("/zatrazi-ponudu");
  await fillRequestForm(client, {
    city: "Novi Sad",
    date: when,
    from: "Futoška 10",
    to: "Bulevar 100",
    email,
  });
  await expect(client.getByText(/Postoji prazna tura/)).toBeVisible();
  await client
    .locator("label")
    .filter({ hasText: "Samo ovoj turi" })
    .filter({ hasText: priceText })
    .first()
    .click();
  await client.getByRole("button", { name: "Pošalji upit" }).click();
  await expect(client).toHaveURL(/\/upit\//, { timeout: 30_000 });
  await expect(client.getByText(`Cena prazne ture: ${priceText}`)).toBeVisible();

  const [req] = await sql<{ id: string; publicToken: string; returnTripId: string }>(
    `select id, "publicToken", "returnTripId" from "Request" where "customerEmail" = $1`,
    [email],
  );
  expect(req.returnTripId).toBeTruthy();

  // 4) Firma: ponuda je popunjena cenom ture
  await owner.goto(`/panel/upiti/${req.id}`);
  await expect(owner.locator("#amount")).toHaveValue(price);
  await owner.getByRole("button", { name: "Pošalji ponudu" }).click();
  await expect(owner.getByText("Vaša ponuda")).toBeVisible();

  // 5) Klijent prihvata → tura je rezervisana
  await client.goto(`/upit/${req.publicToken}`);
  await client.getByRole("button", { name: "Prihvati ponudu" }).click();
  await client.getByRole("button", { name: /Da, prihvatam|Potvrdi/ }).click();
  await expect
    .poll(
      async () =>
        (await sql<{ status: string }>(`select status from "ReturnTrip" where id = $1`, [
          req.returnTripId,
        ]))[0].status,
    )
    .toBe("BOOKED");
});
