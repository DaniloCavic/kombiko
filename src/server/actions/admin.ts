"use server";

import { revalidatePath } from "next/cache";
import { createElement } from "react";
import { z } from "zod";

import { db } from "@/lib/db";
import { sendEmail } from "@/lib/email/send";
import { CompanyApprovedEmail, CompanyRejectedEmail } from "@/lib/email/templates/company-review";
import { appUrl } from "@/lib/env";
import { requireAdmin } from "@/lib/permissions";

import { normalizePhone, phoneSchema } from "@/lib/validation/phone";

import { type ActionResult, GENERIC_ERROR, invalid } from "./types";

const idSchema = z.uuid();

/** A1: odobri firmu → ACTIVE, email firmi. */
export async function approveCompany(companyId: string): Promise<ActionResult> {
  await requireAdmin();
  if (!idSchema.safeParse(companyId).success) return { ok: false, error: GENERIC_ERROR };
  const company = await db.company.update({
    where: { id: companyId },
    data: { status: "ACTIVE", rejectReason: null },
    select: { name: true, email: true, slug: true },
  });
  await sendEmail({
    to: company.email,
    subject: "Vaša firma je odobrena – Kombiko",
    template: "company_approved",
    entityId: companyId,
    once: true,
    react: createElement(CompanyApprovedEmail, {
      companyName: company.name,
      profileUrl: `${appUrl()}/f/${company.slug}`,
      appUrl: appUrl(),
    }),
  });
  revalidatePath("/admin", "layout");
  return { ok: true };
}

const reasonSchema = z
  .string()
  .trim()
  .min(5, "Napišite razlog (najmanje 5 znakova).")
  .max(500, "Razlog je predugačak.");

/** A1: odbij uz razlog → ostaje PENDING sa razlogom, email firmi. */
export async function rejectCompany(companyId: string, reason: string): Promise<ActionResult> {
  await requireAdmin();
  const parsed = reasonSchema.safeParse(reason);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  if (!idSchema.safeParse(companyId).success) return { ok: false, error: GENERIC_ERROR };

  const company = await db.company.update({
    where: { id: companyId },
    data: { status: "PENDING", rejectReason: parsed.data },
    select: { name: true, email: true },
  });
  await sendEmail({
    to: company.email,
    subject: "Profil firme treba dopuniti – Kombiko",
    template: "company_rejected",
    entityId: companyId,
    react: createElement(CompanyRejectedEmail, {
      companyName: company.name,
      reason: parsed.data,
      panelUrl: `${appUrl()}/panel`,
      appUrl: appUrl(),
    }),
  });
  revalidatePath("/admin", "layout");
  return { ok: true };
}

/** „Registrovana firma": admin je ručno proverio PIB. */
export async function setCompanyVerified(
  companyId: string,
  verified: boolean,
): Promise<ActionResult> {
  await requireAdmin();
  if (!idSchema.safeParse(companyId).success) return { ok: false, error: GENERIC_ERROR };
  await db.company.update({ where: { id: companyId }, data: { isVerified: verified } });
  revalidatePath("/admin", "layout");
  return { ok: true };
}

/** A2: blokira firmu (skrivena iz pretrage, ne prima upite) ili je vraća u aktivne. */
export async function setCompanyBlocked(
  companyId: string,
  blocked: boolean,
): Promise<ActionResult> {
  await requireAdmin();
  if (!idSchema.safeParse(companyId).success) return { ok: false, error: GENERIC_ERROR };
  await db.company.update({
    where: { id: companyId },
    data: { status: blocked ? "BLOCKED" : "ACTIVE" },
  });
  revalidatePath("/admin", "layout");
  revalidatePath("/", "layout");
  return { ok: true };
}

/** A2: „Preporučeno“ i više mesto u listi (ručno, pored Pro paketa). */
export async function setCompanyFeatured(
  companyId: string,
  featured: boolean,
): Promise<ActionResult> {
  await requireAdmin();
  if (!idSchema.safeParse(companyId).success) return { ok: false, error: GENERIC_ERROR };
  await db.company.update({ where: { id: companyId }, data: { isFeatured: featured } });
  revalidatePath("/admin", "layout");
  return { ok: true };
}

const adminCompanySchema = z.object({
  name: z.string().trim().min(2, "Unesite naziv.").max(80),
  phone: phoneSchema,
  email: z.string().trim().pipe(z.email("Email adresa nije ispravna.")),
  pib: z
    .string()
    .trim()
    .regex(/^(\d{9})?$/, "PIB ima 9 cifara."),
});

/** A2: admin ispravlja osnovne podatke firme (naziv, telefon, email, PIB). */
export async function adminUpdateCompany(
  companyId: string,
  input: z.input<typeof adminCompanySchema>,
): Promise<ActionResult> {
  await requireAdmin();
  if (!idSchema.safeParse(companyId).success) return { ok: false, error: GENERIC_ERROR };
  const parsed = adminCompanySchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const d = parsed.data;
  await db.company.update({
    where: { id: companyId },
    data: {
      name: d.name,
      phone: normalizePhone(d.phone)!,
      email: d.email.toLowerCase(),
      pib: d.pib || null,
      ...(d.pib ? {} : { isVerified: false }),
    },
  });
  revalidatePath("/admin", "layout");
  return { ok: true };
}
