"use server";

import { APIError } from "better-auth/api";
import { headers } from "next/headers";

import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { clientIp, createRateLimiter } from "@/lib/rate-limit";
import { type SignUpInput, signUpSchema } from "@/lib/validation/auth";
import { type CompanyRegistrationInput, companyRegistrationSchema } from "@/lib/validation/company";
import { normalizePhone } from "@/lib/validation/phone";
import { createCompanyWithSubscription } from "@/server/services/company";

import { type ActionResult, GENERIC_ERROR, invalid } from "./types";

const limiter = createRateLimiter({ windowMs: 10 * 60 * 1000, max: 5 });

/**
 * Registracija firme (F1): nalog vlasnika + firma + probni period, pa email za potvrdu.
 * Ako pravljenje firme ne uspe, nalog se briše da korisnik može ponovo da se registruje.
 */
export async function registerCompanyAccount(
  input: CompanyRegistrationInput,
): Promise<ActionResult<{ email: string }>> {
  const h = await headers();
  if (!limiter.check(clientIp(h)).ok) {
    return { ok: false, error: "Previše pokušaja. Sačekajte malo pa pokušajte ponovo." };
  }

  const parsed = companyRegistrationSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const data = parsed.data;
  const email = data.email.toLowerCase();
  const phone = normalizePhone(data.phone)!;

  if (await db.user.findUnique({ where: { email }, select: { id: true } })) {
    return {
      ok: false,
      error: "Nalog sa ovom email adresom već postoji. Prijavite se ili koristite drugu adresu.",
      fieldErrors: { email: "Ova adresa je već registrovana." },
    };
  }

  let userId: string;
  try {
    const result = await auth.api.signUpEmail({
      body: {
        name: data.name,
        email,
        password: data.password,
        phone,
        callbackURL: "/potvrda-emaila",
      },
      headers: h,
    });
    userId = result.user.id;
  } catch (e) {
    if (e instanceof APIError && String(e.body?.code ?? "").startsWith("USER_ALREADY_EXISTS")) {
      return { ok: false, error: "Nalog sa ovom email adresom već postoji." };
    }
    console.error("[registration] signUp failed:", e);
    return { ok: false, error: GENERIC_ERROR };
  }

  try {
    await createCompanyWithSubscription({
      userId,
      name: data.companyName,
      cityId: data.cityId,
      phone,
      email,
      pib: data.pib,
      mb: data.mb,
    });
  } catch (e) {
    console.error("[registration] company creation failed:", e);
    await db.user.delete({ where: { id: userId } }).catch(() => undefined);
    return { ok: false, error: GENERIC_ERROR };
  }

  return { ok: true, data: { email } };
}

/**
 * Nalog klijenta (Sprint 8): samo korisnik, bez firme. Istorija upita se vezuje po emailu
 * i prikazuje tek kad je email potvrđen, pa se vide i upiti poslati pre registracije.
 */
export async function registerClientAccount(
  input: SignUpInput,
): Promise<ActionResult<{ email: string }>> {
  const h = await headers();
  if (!limiter.check(clientIp(h)).ok) {
    return { ok: false, error: "Previše pokušaja. Sačekajte malo pa pokušajte ponovo." };
  }
  const parsed = signUpSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const data = parsed.data;
  const email = data.email.toLowerCase();

  if (await db.user.findUnique({ where: { email }, select: { id: true } })) {
    return {
      ok: false,
      error: "Nalog sa ovom email adresom već postoji. Prijavite se ili koristite drugu adresu.",
      fieldErrors: { email: "Ova adresa je već registrovana." },
    };
  }

  try {
    await auth.api.signUpEmail({
      body: {
        name: data.name,
        email,
        password: data.password,
        phone: normalizePhone(data.phone)!,
        callbackURL: "/potvrda-emaila",
      },
      headers: h,
    });
  } catch (e) {
    if (e instanceof APIError && String(e.body?.code ?? "").startsWith("USER_ALREADY_EXISTS")) {
      return { ok: false, error: "Nalog sa ovom email adresom već postoji." };
    }
    console.error("[registration] client signUp failed:", e);
    return { ok: false, error: GENERIC_ERROR };
  }
  return { ok: true, data: { email } };
}
