import { expect, test } from "@playwright/test";

import { closeDb, day, fillRequestForm, login, mockGeo, sql, testPhone } from "./helpers";

/**
 * Sprint 8 – nalog klijenta: upit bez naloga → posao sa koracima (vozač krenuo, stigao,
 * utovareno, završeno) → ocena preko linka → registracija sa istim emailom → u nalogu se vide
 * raniji prevoz i ocena. Posao bez ocene starije od 30 dana više ne može da se oceni.
 */
test.afterAll(closeDb);

test("istorija po emailu, praćenje statusa i rok od 30 dana za ocenu", async ({ browser }) => {
  test.setTimeout(300_000);
  const stamp = Date.now();
  const email = `e2e-klijent-${stamp}@example.com`;
  const password = "test12345";
  const [firm] = await sql<{ slug: string }>(
    `select c.slug from "Company" c join "CompanyMember" m on m."companyId" = c.id
     join "user" u on u.id = m."userId" where u.email = 'vlasnik5@demo.kombiko.rs' limit 1`,
  );
  expect(firm, "demo firma vlasnik5 postoji (pnpm db:seed uz SEED_DEMO=1)").toBeTruthy();

  // 1) Upit bez naloga
  const client = await (await browser.newContext()).newPage();
  await mockGeo(client);
  await client.goto(`/zatrazi-ponudu?firma=${firm.slug}`);
  await fillRequestForm(client, {
    city: "Novi Sad",
    date: day(5),
    from: "Futoška 10",
    to: "Zmaj Jovina 5",
    email,
    name: `Klijent Nalog ${stamp}`,
  });
  await client.getByRole("button", { name: "Pošalji upit" }).click();
  await expect(client).toHaveURL(/\/upit\//, { timeout: 30_000 });
  await expect(client.getByRole("link", { name: "Napravite nalog" })).toBeVisible();
  const [req] = await sql<{ id: string; publicToken: string }>(
    `select id, "publicToken" from "Request" where "customerEmail" = $1`,
    [email],
  );

  // 2) Ponuda i prihvatanje
  const owner = await (await browser.newContext()).newPage();
  await login(owner, "vlasnik5@demo.kombiko.rs");
  await owner.goto(`/panel/upiti/${req.id}`);
  const amount = owner.locator("#amount");
  await expect(amount).not.toHaveValue("");
  await amount.fill("9000");
  await expect(amount).toHaveValue("9000");
  await owner.getByRole("button", { name: "Pošalji ponudu" }).click();
  await expect(owner.getByText("Vaša ponuda")).toBeVisible();
  await client.goto(`/upit/${req.publicToken}`);
  await client.getByRole("button", { name: "Prihvati ponudu" }).click();
  await client.getByRole("button", { name: /Da, prihvatam|Potvrdi/ }).click();
  await expect
    .poll(async () => (await sql(`select id from "Job" where "requestId" = $1`, [req.id])).length)
    .toBe(1);
  const [job] = await sql<{ id: string }>(`select id from "Job" where "requestId" = $1`, [req.id]);

  // 3) Firma beleži korake; klijent ih vidi na stranici upita
  // Ostaci prekinutih prethodnih pokretanja ovog testa ne smeju da drže kombi zauzetim.
  await sql(
    `update "Job" set status = 'CANCELLED' where status = 'IN_PROGRESS' and "requestId" in
       (select id from "Request" where "customerEmail" like 'e2e-klijent-%')`,
  );
  // Polazak traži kombi: dodeljujemo slobodan aktivan kombi firme.
  await sql(
    `update "Job" set date = current_date, "vehicleId" = (
       select v.id from "Vehicle" v where v."companyId" = "Job"."companyId" and v."isActive"
         and not exists (select 1 from "Job" o where o."vehicleId" = v.id and o.status = 'IN_PROGRESS')
       limit 1)
     where id = $1`,
    [job.id],
  );
  await owner.goto(`/panel/poslovi/${job.id}`);
  await owner.getByRole("button", { name: "Krenuo" }).first().click();
  await expect(owner.getByRole("button", { name: "Krenuo" })).toHaveCount(0);
  await owner.getByRole("button", { name: "Stigao na preuzimanje" }).first().click();
  await expect(owner.getByRole("button", { name: "Utovareno, na putu" }).first()).toBeVisible();
  await client.goto(`/upit/${req.publicToken}`);
  const steps = client.getByRole("list", { name: "Status prevoza" });
  await expect(steps.getByText("Vozač je na adresi preuzimanja")).toBeVisible();
  const [departed] = await sql(
    `select id from "NotificationLog" where template = 'driver_departed_client' and "entityId" = $1`,
    [job.id],
  );
  expect(departed, "email klijentu kad vozač krene").toBeTruthy();

  await owner.getByRole("button", { name: "Utovareno, na putu" }).first().click();
  await expect(owner.getByRole("button", { name: "Utovareno, na putu" })).toHaveCount(0);
  await owner.getByRole("button", { name: "Završeno" }).first().click();
  const paid = owner.locator('label:has-text("Naplaćeno") input');
  await paid.fill("9000");
  // Forma za završetak je roditelj polja „Naplaćeno“; na stranici ima i drugih „Sačuvaj“.
  await owner
    .locator("div", { has: paid })
    .filter({ has: owner.getByRole("button", { name: "Sačuvaj" }) })
    .last()
    .getByRole("button", { name: "Sačuvaj" })
    .click();
  await expect(owner.getByText("Posao je završen.").first()).toBeVisible();

  // 4) Ocena preko linka, bez naloga
  const [{ reviewToken }] = await sql<{ reviewToken: string }>(
    `select "reviewToken" from "Job" where id = $1`,
    [job.id],
  );
  await client.goto(`/ocena/${reviewToken}`);
  await client.locator('button[aria-label="5 od 5"]').click();
  await client.locator('textarea[placeholder^="Tačni"]').fill(`Odlični momci ${stamp}.`);
  await client.getByRole("button", { name: "Da", exact: true }).first().click(); // došao je taj kombi
  await client.getByRole("button", { name: "Ne, sve je u redu" }).click();
  await client.getByRole("button", { name: "Pošalji ocenu" }).click();
  await expect(client.getByText(/Hvala/).first()).toBeVisible();

  // 5) Registracija sa istim emailom (link sa stranice upita popunjava email)
  await client.goto(`/registracija?tip=klijent&email=${encodeURIComponent(email)}`);
  await expect(client.locator("#email")).toHaveValue(email);
  await client.locator("#name").fill(`Klijent Nalog ${stamp}`);
  await client.locator("#phone").fill(testPhone());
  await client.locator("#password").fill(password);
  await client.locator("#passwordConfirm").fill(password);
  await client.locator('input[name="acceptTerms"]').check();
  await client.getByRole("button", { name: "Napravi nalog" }).click();
  await expect(client.getByText("Proverite email")).toBeVisible();
  await sql(`update "user" set "emailVerified" = true where email = $1`, [email]);

  // 6) Prijava vodi u nalog; raniji prevoz i ocena su u istoriji
  await login(client, email, password);
  await expect(client).toHaveURL(/\/moj-nalog/);
  await expect(client.getByText(`„Odlični momci ${stamp}.“`)).toBeVisible();
  await expect(client.getByText("Završeno").first()).toBeVisible();

  // 7) Neocenjen posao: „Oceni“ u roku, posle 30 dana rok je istekao
  await sql(`delete from "Review" where "jobId" = $1`, [job.id]);
  await client.reload();
  await expect(client.getByRole("link", { name: "Oceni" })).toBeVisible();
  await sql(`update "Job" set "completedAt" = now() - interval '31 days' where id = $1`, [job.id]);
  await client.reload();
  await expect(client.getByText("Rok za ocenu (30 dana) je istekao.")).toBeVisible();
  await client.goto(`/ocena/${reviewToken}`);
  await expect(client.getByText("Rok za ocenu je istekao")).toBeVisible();
});
