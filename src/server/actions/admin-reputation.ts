"use server";

import { revalidatePath } from "next/cache";
import { createElement } from "react";
import { z } from "zod";

import { db } from "@/lib/db";
import { sendEmail } from "@/lib/email/send";
import { DisputeDecidedEmail } from "@/lib/email/templates/reputation";
import { appUrl } from "@/lib/env";
import { requireAdmin } from "@/lib/permissions";
import { INCIDENT_LABELS } from "@/lib/reliability";
import { normalizePhone } from "@/lib/validation/phone";
import { decisionSchema } from "@/lib/validation/review";
import { recomputeRating } from "@/server/services/reputation";

import { type ActionResult, GENERIC_ERROR, invalid } from "./types";

const idSchema = z.uuid();

function refresh() {
  revalidatePath("/admin/ocene");
  revalidatePath("/panel/ocene");
  revalidatePath("/f/[slug]", "page");
}

/** A4: odluka o sporu – „ukloni“ ili „ostavi“, uz obrazloženje; email firmi i klijentu. */
export async function decideDispute(
  disputeId: string,
  input: { decision: "REMOVED" | "KEPT"; note: string },
): Promise<ActionResult> {
  await requireAdmin();
  if (!idSchema.safeParse(disputeId).success) return { ok: false, error: GENERIC_ERROR };
  const parsed = decisionSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const { decision, note } = parsed.data;

  const dispute = await db.dispute.findUnique({
    where: { id: disputeId },
    select: {
      id: true,
      status: true,
      companyId: true,
      company: { select: { email: true } },
      review: {
        select: {
          id: true,
          rating: true,
          job: { select: { customer: { select: { email: true } } } },
        },
      },
      incident: {
        select: {
          id: true,
          kind: true,
          job: { select: { customer: { select: { email: true } } } },
        },
      },
    },
  });
  if (!dispute || dispute.status !== "OPEN")
    return { ok: false, error: "O ovom sporu je već odlučeno." };

  await db.$transaction(async (tx) => {
    await tx.dispute.update({
      where: { id: dispute.id },
      data: { status: decision, decisionNote: note, decidedAt: new Date() },
    });
    if (dispute.review) {
      await tx.review.update({
        where: { id: dispute.review.id },
        data: { isReported: false, ...(decision === "REMOVED" ? { isHidden: true } : {}) },
      });
    }
    if (dispute.incident) {
      await tx.incident.update({
        where: { id: dispute.incident.id },
        data: { status: decision === "REMOVED" ? "DISMISSED" : "CONFIRMED" },
      });
    }
  });
  if (dispute.review) await recomputeRating(dispute.companyId);

  const what = dispute.review
    ? `ocenu ${dispute.review.rating}/5`
    : `prijavu „${INCIDENT_LABELS[dispute.incident!.kind].toLowerCase()}“`;
  const outcome =
    decision === "REMOVED"
      ? dispute.review
        ? "ocena je uklonjena"
        : "prijava je obrisana i ne računa se"
      : dispute.review
        ? "ocena ostaje"
        : "prijava ostaje";
  const clientEmail =
    dispute.review?.job.customer?.email ?? dispute.incident?.job?.customer?.email ?? null;
  for (const to of [dispute.company.email, clientEmail].filter((e): e is string => !!e)) {
    await sendEmail({
      to,
      subject: "Odluka o prijavi – Kombiko",
      template: "dispute_decided",
      entityId: dispute.id,
      once: true,
      react: createElement(DisputeDecidedEmail, { what, outcome, note, appUrl: appUrl() }),
    });
  }
  refresh();
  return { ok: true };
}

/** A4: ručno sakrij ili vrati ocenu. */
export async function setReviewHidden(reviewId: string, hidden: boolean): Promise<ActionResult> {
  await requireAdmin();
  if (!idSchema.safeParse(reviewId).success) return { ok: false, error: GENERIC_ERROR };
  const review = await db.review.update({
    where: { id: reviewId },
    data: { isHidden: hidden },
    select: { companyId: true },
  });
  await recomputeRating(review.companyId);
  refresh();
  return { ok: true };
}

/** A4: skidanje blokade broja – računaju se samo novi slučajevi posle ovog trenutka. */
export async function unblockPhone(phoneInput: string, noteInput: string): Promise<ActionResult> {
  await requireAdmin();
  const phone = normalizePhone(String(phoneInput));
  if (!phone) return { ok: false, error: "Broj telefona nije ispravan." };
  const note =
    String(noteInput ?? "")
      .trim()
      .slice(0, 300) || null;
  await db.phoneUnblock.upsert({
    where: { phone },
    create: { phone, note },
    update: { unblockedAt: new Date(), note },
  });
  refresh();
  return { ok: true };
}
