"use server";

import { revalidatePath } from "next/cache";
import { createElement } from "react";

import { db } from "@/lib/db";
import { sendEmail } from "@/lib/email/send";
import { DisputeOpenedAdminEmail } from "@/lib/email/templates/reputation";
import { appUrl } from "@/lib/env";
import { requireCompanyMember } from "@/lib/permissions";
import { disputeReasonLabel, INCIDENT_LABELS } from "@/lib/reliability";
import { isEvidenceKey } from "@/lib/validation/request";
import { type RemovalInput, removalSchema, replySchema } from "@/lib/validation/review";

import { type ActionResult, GENERIC_ERROR, invalid } from "./types";

function refresh() {
  revalidatePath("/panel/ocene");
  revalidatePath("/f/[slug]", "page");
}

/** F12: jedan javni odgovor na ocenu. */
export async function replyToReview(
  companyId: string,
  reviewId: string,
  input: { reply: string },
): Promise<ActionResult> {
  await requireCompanyMember(companyId);
  const parsed = replySchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const r = await db.review.updateMany({
    where: { id: reviewId, companyId, reply: null },
    data: { reply: parsed.data.reply, repliedAt: new Date() },
  });
  if (r.count !== 1) return { ok: false, error: "Na ovu ocenu ste već odgovorili." };
  refresh();
  return { ok: true };
}

/** F12: jedan javni odgovor na prijavu klijenta („firma nije došla / otkazala“). */
export async function replyToIncident(
  companyId: string,
  incidentId: string,
  input: { reply: string },
): Promise<ActionResult> {
  await requireCompanyMember(companyId);
  const parsed = replySchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const r = await db.incident.updateMany({
    where: {
      id: incidentId,
      companyId,
      reply: null,
      kind: { in: ["COMPANY_NO_SHOW", "COMPANY_LATE_CANCEL"] },
    },
    data: { reply: parsed.data.reply, repliedAt: new Date() },
  });
  if (r.count !== 1) return { ok: false, error: "Na ovu prijavu ste već odgovorili." };
  refresh();
  return { ok: true };
}

/** F12: „Zatraži uklanjanje“ ocene ili prijave – admin odlučuje (A4); do tada oznaka „Osporeno“. */
export async function requestRemoval(
  companyId: string,
  target: { reviewId?: string; incidentId?: string },
  input: RemovalInput,
): Promise<ActionResult> {
  await requireCompanyMember(companyId);
  const parsed = removalSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const d = parsed.data;
  if (!d.photoKeys.every((k) => isEvidenceKey(k, d.draftId)))
    return { ok: false, error: GENERIC_ERROR };

  let what: string;
  if (target.reviewId) {
    const review = await db.review.findFirst({
      where: { id: target.reviewId, companyId, isHidden: false },
      select: {
        id: true,
        rating: true,
        disputes: { where: { openedBy: "COMPANY" }, select: { id: true } },
      },
    });
    if (!review) return { ok: false, error: GENERIC_ERROR };
    if (review.disputes.length)
      return { ok: false, error: "Za ovu ocenu ste već tražili proveru." };
    await db.$transaction([
      db.dispute.create({
        data: {
          companyId,
          reviewId: review.id,
          openedBy: "COMPANY",
          reason: d.reason,
          explanation: d.explanation,
          evidenceKeys: d.photoKeys,
        },
      }),
      db.review.update({ where: { id: review.id }, data: { isReported: true } }),
    ]);
    what = `uklanjanje ocene ${review.rating}/5 (${disputeReasonLabel(d.reason).toLowerCase()})`;
  } else if (target.incidentId) {
    const incident = await db.incident.findFirst({
      where: {
        id: target.incidentId,
        companyId,
        status: "OPEN",
        kind: { in: ["COMPANY_NO_SHOW", "COMPANY_LATE_CANCEL"] },
      },
      select: {
        id: true,
        kind: true,
        disputes: { where: { openedBy: "COMPANY" }, select: { id: true } },
      },
    });
    if (!incident) return { ok: false, error: GENERIC_ERROR };
    if (incident.disputes.length)
      return { ok: false, error: "Za ovu prijavu ste već tražili proveru." };
    await db.dispute.create({
      data: {
        companyId,
        incidentId: incident.id,
        openedBy: "COMPANY",
        reason: d.reason,
        explanation: d.explanation,
        evidenceKeys: d.photoKeys,
      },
    });
    what = `uklanjanje prijave „${INCIDENT_LABELS[incident.kind].toLowerCase()}“`;
  } else {
    return { ok: false, error: GENERIC_ERROR };
  }

  const admin = process.env.ADMIN_EMAIL;
  if (admin) {
    const company = await db.company.findUnique({
      where: { id: companyId },
      select: { name: true },
    });
    await sendEmail({
      to: admin,
      subject: "Firma traži proveru ocene ili prijave",
      template: "dispute_admin",
      entityId: target.reviewId ?? target.incidentId,
      once: true,
      react: createElement(DisputeOpenedAdminEmail, {
        who: `Firma ${company?.name ?? ""}`,
        what,
        url: `${appUrl()}/admin/ocene`,
        appUrl: appUrl(),
      }),
    });
  }
  refresh();
  return { ok: true };
}
