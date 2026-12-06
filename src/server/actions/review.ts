"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { createElement } from "react";

import { db } from "@/lib/db";
import { sendEmail } from "@/lib/email/send";
import {
  DisputeOpenedAdminEmail,
  IncidentReportedCompanyEmail,
  NewReviewCompanyEmail,
} from "@/lib/email/templates/reputation";
import { appUrl } from "@/lib/env";
import { formatDateOnly, toDateInputValue } from "@/lib/format";
import { clientIp, createRateLimiter } from "@/lib/rate-limit";
import { reviewOpen } from "@/lib/job-progress";
import { appointmentPassed, INCIDENT_LABELS } from "@/lib/reliability";
import { isEvidenceKey } from "@/lib/validation/request";
import {
  type CompanyIncidentInput,
  companyIncidentSchema,
  type ObjectionInput,
  objectionSchema,
  type ReviewInput,
  reviewSchema,
} from "@/lib/validation/review";
import { recomputeRating } from "@/server/services/reputation";

import { type ActionResult, GENERIC_ERROR, invalid } from "./types";

/** Klijent nema nalog: pravo daje token iz linka; broj pokušaja ograničavamo po IP-u. */
const limiter = createRateLimiter({ windowMs: 10 * 60 * 1000, max: 20 });
async function limited() {
  return !limiter.check(clientIp(await headers())).ok;
}
const TOO_MANY = { ok: false as const, error: "Previše pokušaja. Sačekajte nekoliko minuta." };

async function companyEmails(companyId: string): Promise<string[]> {
  const c = await db.company.findUnique({ where: { id: companyId }, select: { email: true } });
  return c ? [c.email] : [];
}

/** K7: ocena posla (jednom po poslu), uz eventualnu prijavu oštećenja. */
export async function submitReview(token: string, input: ReviewInput): Promise<ActionResult> {
  if (await limited()) return TOO_MANY;
  if (typeof token !== "string" || token.length < 16) return { ok: false, error: GENERIC_ERROR };
  const parsed = reviewSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const d = parsed.data;
  if (!d.photoKeys.every((k) => isEvidenceKey(k, d.draftId)))
    return { ok: false, error: GENERIC_ERROR };

  const job = await db.job.findUnique({
    where: { reviewToken: token },
    select: {
      id: true,
      companyId: true,
      status: true,
      date: true,
      completedAt: true,
      review: { select: { id: true } },
      vehicle: { select: { plate: true } },
    },
  });
  if (!job || job.status !== "DONE") return { ok: false, error: "Link za ocenu nije ispravan." };
  if (job.review) return { ok: false, error: "Ovaj prevoz je već ocenjen. Hvala!" };
  if (!reviewOpen(job.completedAt ?? job.date)) {
    return { ok: false, error: "Rok za ocenu (30 dana od prevoza) je istekao." };
  }
  const askedVehicle = !!job.vehicle?.plate;
  if (askedVehicle && typeof d.vehicleMatched !== "boolean") {
    return {
      ok: false,
      error: "Odgovorite da li je došao navedeni kombi.",
      fieldErrors: { vehicleMatched: "Odgovorite na pitanje." },
    };
  }

  try {
    await db.review.create({
      data: {
        companyId: job.companyId,
        jobId: job.id,
        rating: d.rating,
        comment: d.comment || null,
        authorName: d.authorName,
        damageReported: d.damageReported,
        vehicleMatched: askedVehicle ? d.vehicleMatched : null,
        damageDescription: d.damageReported ? d.damageDescription : null,
        damagePhotoKeys: d.damageReported ? d.photoKeys : [],
      },
    });
  } catch {
    return { ok: false, error: "Ovaj prevoz je već ocenjen. Hvala!" };
  }
  await recomputeRating(job.companyId);

  for (const to of await companyEmails(job.companyId)) {
    await sendEmail({
      to,
      subject: d.damageReported ? "Nova ocena uz prijavu oštećenja" : `Nova ocena: ${d.rating}/5`,
      template: "new_review_company",
      entityId: job.id,
      once: true,
      react: createElement(NewReviewCompanyEmail, {
        rating: d.rating,
        damage: d.damageReported,
        url: `${appUrl()}/panel/ocene`,
        appUrl: appUrl(),
      }),
    });
  }
  revalidatePath(`/ocena/${token}`);
  return { ok: true };
}

/** K6: posle dogovorenog vremena klijent prijavljuje da firma nije došla ili je otkazala. */
export async function reportCompanyIncident(
  requestToken: string,
  input: CompanyIncidentInput,
): Promise<ActionResult> {
  if (await limited()) return TOO_MANY;
  if (typeof requestToken !== "string") return { ok: false, error: GENERIC_ERROR };
  const parsed = companyIncidentSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);

  const request = await db.request.findUnique({
    where: { publicToken: requestToken },
    select: {
      job: {
        select: {
          id: true,
          companyId: true,
          status: true,
          date: true,
          time: true,
          incidents: {
            where: { kind: { in: ["COMPANY_NO_SHOW", "COMPANY_LATE_CANCEL"] } },
            select: { id: true },
          },
        },
      },
    },
  });
  const job = request?.job;
  if (!job) return { ok: false, error: GENERIC_ERROR };
  if (job.status === "DONE")
    return {
      ok: false,
      error: "Firma je označila prevoz kao završen. Ako nešto nije u redu, ostavite ocenu.",
    };
  if (job.incidents.length) return { ok: false, error: "Prijava je već poslata." };
  if (!appointmentPassed(toDateInputValue(job.date), job.time, new Date())) {
    return { ok: false, error: "Prijava je moguća tek posle dogovorenog vremena." };
  }

  await db.incident.create({
    data: {
      companyId: job.companyId,
      jobId: job.id,
      kind: parsed.data.kind,
      description: parsed.data.description,
    },
  });
  for (const to of await companyEmails(job.companyId)) {
    await sendEmail({
      to,
      subject: `Prijava klijenta: ${INCIDENT_LABELS[parsed.data.kind].toLowerCase()}`,
      template: "incident_company",
      entityId: job.id,
      once: true,
      react: createElement(IncidentReportedCompanyEmail, {
        kindText: INCIDENT_LABELS[parsed.data.kind].toLowerCase(),
        dateText: `${formatDateOnly(job.date)}${job.time ? ` u ${job.time}` : ""}`,
        url: `${appUrl()}/panel/ocene?tab=prijave`,
        appUrl: appUrl(),
      }),
    });
  }
  revalidatePath(`/upit/${requestToken}`);
  return { ok: true };
}

/** F7/A4: prigovor klijenta na „nije bio na adresi / otkazao u poslednji čas“ – ide adminu. */
export async function submitObjection(token: string, input: ObjectionInput): Promise<ActionResult> {
  if (await limited()) return TOO_MANY;
  if (typeof token !== "string" || token.length < 16) return { ok: false, error: GENERIC_ERROR };
  const parsed = objectionSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const d = parsed.data;
  if (!d.photoKeys.every((k) => isEvidenceKey(k, d.draftId)))
    return { ok: false, error: GENERIC_ERROR };

  const incident = await db.incident.findUnique({
    where: { objectionToken: token },
    select: {
      id: true,
      companyId: true,
      kind: true,
      status: true,
      disputes: { where: { openedBy: "CLIENT" }, select: { id: true } },
    },
  });
  if (!incident) return { ok: false, error: "Link nije ispravan." };
  if (incident.disputes.length)
    return { ok: false, error: "Prigovor je već poslat. Javićemo Vam odluku emailom." };
  if (incident.status !== "OPEN") return { ok: false, error: "O ovom slučaju je već odlučeno." };

  await db.dispute.create({
    data: {
      companyId: incident.companyId,
      incidentId: incident.id,
      openedBy: "CLIENT",
      reason: "client_objection",
      explanation: d.explanation,
      evidenceKeys: d.photoKeys,
    },
  });
  const admin = process.env.ADMIN_EMAIL;
  if (admin) {
    await sendEmail({
      to: admin,
      subject: "Prigovor klijenta čeka odluku",
      template: "dispute_admin",
      entityId: incident.id,
      once: true,
      react: createElement(DisputeOpenedAdminEmail, {
        who: "Klijent",
        what: `prigovor na „${INCIDENT_LABELS[incident.kind].toLowerCase()}“`,
        url: `${appUrl()}/admin/ocene`,
        appUrl: appUrl(),
      }),
    });
  }
  revalidatePath(`/prigovor/${token}`);
  return { ok: true };
}
