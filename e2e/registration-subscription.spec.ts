import { expect, test } from "@playwright/test";

import { closeDb, login, sql, testPhone } from "./helpers";

/**
 * Registracija nove firme (probni period) i istek pretplate preko dnevnog crona:
 * TRIAL kome je prošao i grace period → EXPIRED, firma se ne vidi javno.
 */
test.afterAll(closeDb);

test("registracija, prijava i istek probnog perioda", async ({ page, request }) => {
  const secret = process.env.CRON_SECRET;
  test.skip(!secret || secret === "promeni-me", "CRON_SECRET nije podešen u .env");
  const stamp = Date.now();
  const email = `e2e-firma-${stamp}@example.com`;
  const password = "test12345";

  await page.goto("/registracija");
  await page.locator("#companyName").fill(`E2E Selidbe ${stamp}`);
  await page.locator("#cityId").selectOption({ label: "Novi Sad" });
  await page.locator("#name").fill("Pera Test");
  await page.locator("#email").fill(email);
  await page.locator("#phone").fill(testPhone());
  await page.locator("#password").fill(password);
  await page.locator("#passwordConfirm").fill(password);
  await page.locator('input[name="acceptTerms"]').check();
  await page.getByRole("button", { name: "Napravi nalog" }).click();
  await expect(page.getByText("Proverite email")).toBeVisible();

  // Link iz emaila se ovde preskače: nalog se potvrđuje direktno u bazi.
  await sql(`update "user" set "emailVerified" = true where email = $1`, [email]);
  await login(page, email, password);
  await expect(page.getByText("Zdravo, Pera")).toBeVisible();

  const [company] = await sql<{ id: string; slug: string }>(
    `select c.id, c.slug from "Company" c join "CompanyMember" m on m."companyId" = c.id
     join "user" u on u.id = m."userId" where u.email = $1`,
    [email],
  );
  const [sub] = await sql<{ status: string }>(
    `select status from "Subscription" where "companyId" = $1`,
    [company.id],
  );
  expect(sub.status).toBe("TRIAL");

  // Probni period i 7 dana grace-a su prošli → cron prebacuje u EXPIRED.
  await sql(
    `update "Subscription" set "trialEndsAt" = now() - interval '40 days' where "companyId" = $1`,
    [company.id],
  );
  const res = await request.post("/api/cron/daily", {
    headers: { Authorization: `Bearer ${secret}` },
  });
  expect(res.status()).toBe(200);
  const [after] = await sql<{ status: string }>(
    `select status from "Subscription" where "companyId" = $1`,
    [company.id],
  );
  expect(after.status).toBe("EXPIRED");

  // Cron bez tajne je odbijen.
  expect((await request.post("/api/cron/daily")).status()).toBe(401);
});
