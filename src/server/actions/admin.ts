"use server";

import { revalidatePath } from "next/cache";
import { createElement } from "react";
import { z } from "zod";

import { db } from "@/lib/db";
import { sendEmail } from "@/lib/email/send";
import { CompanyApprovedEmail, CompanyRejectedEmail } from "@/lib/email/templates/company-review";
import { appUrl } from "@/lib/env";
import { requireAdmin } from "@/lib/permissions";

import { type ActionResult, GENERIC_ERROR } from "./types";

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
