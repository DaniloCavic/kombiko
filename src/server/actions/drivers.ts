"use server";

import { randomUUID } from "node:crypto";

import { hashPassword } from "better-auth/crypto";
import { revalidatePath } from "next/cache";
import { createElement } from "react";
import { z } from "zod";

import { db } from "@/lib/db";
import { sendEmail } from "@/lib/email/send";
import { DriverWelcomeEmail } from "@/lib/email/templates/driver";
import { appUrl } from "@/lib/env";
import { requireCompanyMember } from "@/lib/permissions";
import {
  type DriverCreateInput,
  driverCreateSchema,
  driverPasswordSchema,
  type DriverUpdateInput,
  driverUpdateSchema,
} from "@/lib/validation/driver";
import { normalizePhone } from "@/lib/validation/phone";
import { signOutEverywhere } from "@/server/services/driver-session";

import { type ActionResult, GENERIC_ERROR, invalid } from "./types";

const idSchema = z.uuid();

function refresh() {
  revalidatePath("/panel/vozaci");
  revalidatePath("/panel", "layout");
}

/** Vozač ove firme (članstvo sa ulogom DRIVER). */
async function companyDriver(companyId: string, memberId: string) {
  if (!idSchema.safeParse(memberId).success) return null;
  return db.companyMember.findFirst({
    where: { id: memberId, companyId, role: "DRIVER" },
    select: { id: true, userId: true, isActive: true },
  });
}

/** Vlasnik pravi nalog vozača: email je potvrđen (vlasnik garantuje), lozinku kaže vozaču. */
export async function createDriver(
  companyId: string,
  input: DriverCreateInput,
): Promise<ActionResult<{ id: string }>> {
  await requireCompanyMember(companyId, { roles: ["OWNER"] });
  const parsed = driverCreateSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const d = parsed.data;
  const email = d.email.toLowerCase();

  if (await db.user.findUnique({ where: { email }, select: { id: true } })) {
    return {
      ok: false,
      error: "Nalog sa ovim emailom već postoji na Kombiku. Vozaču treba poseban email.",
      fieldErrors: { email: "Email je već zauzet." },
    };
  }
  const company = await db.company.findUnique({
    where: { id: companyId },
    select: { name: true },
  });
  if (!company) return { ok: false, error: GENERIC_ERROR };

  const userId = randomUUID();
  let memberId: string;
  try {
    const password = await hashPassword(d.password);
    const member = await db.$transaction(async (tx) => {
      await tx.user.create({
        data: {
          id: userId,
          email,
          name: d.name,
          phone: normalizePhone(d.phone),
          emailVerified: true,
          accounts: {
            create: {
              id: randomUUID(),
              accountId: userId,
              providerId: "credential",
              password,
            },
          },
        },
      });
      return tx.companyMember.create({
        data: { companyId, userId, role: "DRIVER" },
        select: { id: true },
      });
    });
    memberId = member.id;
  } catch (e) {
    if ((e as { code?: string }).code === "P2002") {
      return { ok: false, error: "Nalog sa ovim emailom već postoji na Kombiku." };
    }
    console.error("[drivers] create failed:", e);
    return { ok: false, error: GENERIC_ERROR };
  }

  await sendEmail({
    to: email,
    subject: `${company.name} vas je dodala kao vozača – Kombiko`,
    template: "driver_welcome",
    entityId: memberId,
    once: true,
    react: createElement(DriverWelcomeEmail, {
      appUrl: appUrl(),
      name: d.name.split(" ")[0],
      companyName: company.name,
      email,
      loginUrl: `${appUrl()}/prijava?next=/vozac`,
    }),
  });
  refresh();
  return { ok: true, data: { id: memberId } };
}

/** Izmena imena i telefona vozača (telefon klijent vidi uz posao). */
export async function updateDriver(
  companyId: string,
  memberId: string,
  input: DriverUpdateInput,
): Promise<ActionResult> {
  await requireCompanyMember(companyId, { roles: ["OWNER"] });
  const driver = await companyDriver(companyId, memberId);
  if (!driver) return { ok: false, error: GENERIC_ERROR };
  const parsed = driverUpdateSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  await db.user.update({
    where: { id: driver.userId },
    data: { name: parsed.data.name, phone: normalizePhone(parsed.data.phone) },
  });
  refresh();
  return { ok: true };
}

/** Isključivanje vozača (npr. više ne radi u firmi): odjava sa svih uređaja, nema prijave. */
export async function setDriverActive(
  companyId: string,
  memberId: string,
  active: boolean,
): Promise<ActionResult> {
  await requireCompanyMember(companyId, { roles: ["OWNER"] });
  const driver = await companyDriver(companyId, memberId);
  if (!driver) return { ok: false, error: GENERIC_ERROR };
  await db.companyMember.update({ where: { id: driver.id }, data: { isActive: active } });
  if (!active) await signOutEverywhere(driver.userId);
  refresh();
  return { ok: true };
}

/** „Odjavi sa svih uređaja“ – kad vozač promeni ili izgubi telefon. */
export async function signOutDriver(companyId: string, memberId: string): Promise<ActionResult> {
  await requireCompanyMember(companyId, { roles: ["OWNER"] });
  const driver = await companyDriver(companyId, memberId);
  if (!driver) return { ok: false, error: GENERIC_ERROR };
  await signOutEverywhere(driver.userId);
  refresh();
  return { ok: true };
}

/** Vlasnik postavlja novu lozinku (vozač je zaboravio, a nema pristup emailu). */
export async function setDriverPassword(
  companyId: string,
  memberId: string,
  password: string,
): Promise<ActionResult> {
  await requireCompanyMember(companyId, { roles: ["OWNER"] });
  const driver = await companyDriver(companyId, memberId);
  if (!driver) return { ok: false, error: GENERIC_ERROR };
  const parsed = driverPasswordSchema.safeParse(password);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const hash = await hashPassword(parsed.data);
  const r = await db.account.updateMany({
    where: { userId: driver.userId, providerId: "credential" },
    data: { password: hash },
  });
  if (r.count === 0) return { ok: false, error: GENERIC_ERROR };
  await signOutEverywhere(driver.userId);
  refresh();
  return { ok: true };
}

/** „I ja vozim“: vlasnik se dodaje u spisak vozača i dobija vozački ekran (Vlasnik ⇄ Vozač). */
export async function setOwnerDrives(companyId: string, drives: boolean): Promise<ActionResult> {
  const { user } = await requireCompanyMember(companyId, { roles: ["OWNER"] });
  const member = await db.companyMember.findUnique({
    where: { companyId_userId: { companyId, userId: user.id } },
    select: { id: true, _count: { select: { driverJobs: { where: { status: "IN_PROGRESS" } } } } },
  });
  if (!member) return { ok: false, error: GENERIC_ERROR };
  if (!drives && member._count.driverJobs > 0) {
    return { ok: false, error: "Imate posao u toku. Isključite ovo kad ga završite." };
  }
  await db.companyMember.update({
    where: { id: member.id },
    data: drives ? { drives: true } : { drives: false, driverSessionId: null },
  });
  refresh();
  return { ok: true };
}
