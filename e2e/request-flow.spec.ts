import { expect, test } from "@playwright/test";

import { closeDb, day, fillRequestForm, login, mockGeo, sql } from "./helpers";

/**
 * Glavni tok: klijent šalje upit firmi → firma daje ponudu → klijent prihvata →
 * firma završava posao → klijent ocenjuje i prijavljuje oštećenje → firma vidi ocenu.
 */
test.afterAll(closeDb);

test("upit → ponuda → posao → ocena sa oštećenjem", async ({ browser }) => {
  // Dug tok kroz više stranica; na hladnom dev serveru prvo prevođenje stranica traje.
  test.setTimeout(300_000);
  const stamp = Date.now();
  const email = `e2e-${stamp}@example.com`;
  const [firm] = await sql<{ slug: string; id: string }>(
    `select c.slug, c.id from "Company" c join "CompanyMember" m on m."companyId" = c.id
     join "user" u on u.id = m."userId" where u.email = 'vlasnik5@demo.kombiko.rs' limit 1`,
  );
  expect(firm, "demo firma vlasnik5 postoji (pnpm db:seed uz SEED_DEMO=1)").toBeTruthy();

  // 1) Klijent šalje upit samo ovoj firmi
  const client = await (await browser.newContext()).newPage();
  await mockGeo(client);
  await client.goto(`/zatrazi-ponudu?firma=${firm.slug}`);
  await fillRequestForm(client, {
    city: "Novi Sad",
    date: day(5),
    from: "Futoška 10",
    to: "Zmaj Jovina 5",
    email,
    name: `E2E Klijent ${stamp}`,
  });
  await client.getByRole("button", { name: "Pošalji upit" }).click();
  await expect(client).toHaveURL(/\/upit\//, { timeout: 30_000 });
  await expect(client.getByText("Upit je poslat").first()).toBeVisible();

  const [req] = await sql<{ id: string; publicToken: string }>(
    `select id, "publicToken" from "Request" where "customerEmail" = $1`,
    [email],
  );
  expect(req).toBeTruthy();

  // 2) Firma daje ponudu
  const owner = await (await browser.newContext()).newPage();
  await login(owner, "vlasnik5@demo.kombiko.rs");
  await owner.goto("/panel/upiti");
  await expect(owner.getByText(`E2E Klijent ${stamp}`).first()).toBeVisible();
  await owner.goto(`/panel/upiti/${req.id}`);
  // Polje dobija predlog cene posle učitavanja; tek tada upisujemo naš iznos.
  const amount = owner.locator("#amount");
  await expect(amount).not.toHaveValue("");
  await amount.fill("8500");
  await expect(amount).toHaveValue("8500");
  await owner.getByRole("button", { name: "Pošalji ponudu" }).click();
  await expect(owner.getByText("Vaša ponuda")).toBeVisible();

  // 3) Klijent prihvata ponudu
  await client.goto(`/upit/${req.publicToken}`);
  await expect(client.getByText("8.500 din").first()).toBeVisible();
  await client.getByRole("button", { name: "Prihvati ponudu" }).click();
  await client.getByRole("button", { name: /Da, prihvatam|Potvrdi/ }).click();
  await expect
    .poll(async () => (await sql(`select id from "Job" where "requestId" = $1`, [req.id])).length)
    .toBe(1);
  const [job] = await sql<{ id: string }>(`select id from "Job" where "requestId" = $1`, [req.id]);

  // 4) Firma: posao je danas → Krenuo → Završeno
  await sql(`update "Job" set date = current_date where id = $1`, [job.id]);
  await owner.goto(`/panel/poslovi/${job.id}`);
  await owner.getByRole("button", { name: "Krenuo" }).first().click();
  await owner.getByRole("button", { name: "Završeno" }).first().click();
  await owner.locator('label:has-text("Naplaćeno") input').fill("8500");
  await owner.getByRole("button", { name: "Sačuvaj" }).first().click();
  await expect(owner.getByText("Posao je završen.").first()).toBeVisible();

  // 5) Klijent ocenjuje 2/5 i prijavljuje oštećenje
  const [{ reviewToken }] = await sql<{ reviewToken: string }>(
    `select "reviewToken" from "Job" where id = $1`,
    [job.id],
  );
  await client.goto(`/ocena/${reviewToken}`);
  await client.locator('button[aria-label="2 od 5"]').click();
  await client.locator('textarea[placeholder^="Tačni"]').fill("Kasnili su i ogrebali ormar.");
  await client.getByRole("button", { name: "Da", exact: true }).click();
  await client.locator('textarea[placeholder^="npr. Ogrebotina"]').fill("Ogrebotina na vratima.");
  await client.getByRole("button", { name: "Pošalji ocenu" }).click();
  await expect(client.getByText(/Hvala/).first()).toBeVisible();

  // 6) Firma vidi ocenu sa oštećenjem
  await owner.goto("/panel/ocene");
  await expect(owner.getByText("Kasnili su i ogrebali ormar.").first()).toBeVisible();
  const [review] = await sql<{ rating: number; damage: boolean }>(
    `select rating, "damageReported" as damage from "Review" where "jobId" = $1`,
    [job.id],
  );
  expect(review.rating).toBe(2);
  expect(review.damage).toBe(true);
});
