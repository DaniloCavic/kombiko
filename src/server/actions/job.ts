"use server";

import { randomBytes } from "node:crypto";

import { revalidatePath } from "next/cache";
import { createElement } from "react";

import { db } from "@/lib/db";
import { sendEmail } from "@/lib/email/send";
import { JobCancelledClientEmail } from "@/lib/email/templates/job";
import { ReviewRequestEmail } from "@/lib/email/templates/reputation";
import { appUrl } from "@/lib/env";
import { formatDateOnly, fromDateInputValue, toDateInputValue } from "@/lib/format";
import { canDo, CANCEL_REASONS, isWithin24h, type JobStatusKey } from "@/lib/jobs";
import { requireCompanyMember } from "@/lib/permissions";
import {
  type CancelJobInput,
  cancelJobSchema,
  type CompleteJobInput,
  completeJobSchema,
  customerNoteSchema,
  type JobPlanInput,
  jobPlanSchema,
  type ManualJobInput,
  manualJobSchema,
} from "@/lib/validation/job";
import { normalizePhone } from "@/lib/validation/phone";

import { type ActionResult, GENERIC_ERROR, invalid } from "./types";

function refresh() {
  revalidatePath("/panel", "layout");
}

async function companyJob(companyId: string, jobId: string) {
  return db.job.findFirst({
    where: { id: jobId, companyId },
    select: {
      id: true,
      status: true,
      requestId: true,
      date: true,
      time: true,
      company: { select: { name: true } },
      customer: { select: { name: true, email: true, phone: true } },
    },
  });
}

/** Vozilo mora biti od iste firme (ili prazno). */
async function checkVehicle(companyId: string, vehicleId: string): Promise<string | null | false> {
  if (!vehicleId) return null;
  const v = await db.vehicle.findFirst({
    where: { id: vehicleId, companyId },
    select: { id: true },
  });
  return v ? v.id : false;
}

/** F7: ručno dodat posao (klijent je zvao telefonom). Klijent se spaja po broju telefona. */
export async function createJob(
  companyId: string,
  input: ManualJobInput,
): Promise<ActionResult<{ id: string }>> {
  await requireCompanyMember(companyId);
  const parsed = manualJobSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const d = parsed.data;

  const vehicleId = await checkVehicle(companyId, d.vehicleId);
  if (vehicleId === false) return { ok: false, error: GENERIC_ERROR };

  let customerId: string;
  if (d.customerId) {
    const c = await db.customer.findFirst({
      where: { id: d.customerId, companyId },
      select: { id: true },
    });
    if (!c) return { ok: false, error: GENERIC_ERROR };
    customerId = c.id;
  } else {
    const phone = normalizePhone(d.customerPhone)!;
    const existing = await db.customer.findFirst({
      where: { companyId, phone },
      select: { id: true },
    });
    customerId =
      existing?.id ??
      (
        await db.customer.create({
          data: {
            companyId,
            name: d.customerName,
            phone,
            email: d.customerEmail ? d.customerEmail.toLowerCase() : null,
          },
          select: { id: true },
        })
      ).id;
  }

  const job = await db.job.create({
    data: {
      companyId,
      customerId,
      vehicleId,
      date: fromDateInputValue(d.date),
      time: d.time || null,
      title: d.title,
      description: d.description || null,
      addresses: d.addresses,
      agreedAmount: d.agreedAmount ?? null,
      note: d.note || null,
    },
    select: { id: true },
  });
  refresh();
  return { ok: true, data: { id: job.id } };
}

/** Termin, vozilo, cena, napomena (i za posao iz upita). */
export async function updateJobPlan(
  companyId: string,
  jobId: string,
  input: JobPlanInput,
): Promise<ActionResult> {
  await requireCompanyMember(companyId);
  const job = await companyJob(companyId, jobId);
  if (!job) return { ok: false, error: GENERIC_ERROR };
  if (!canDo(job.status as JobStatusKey, "edit"))
    return { ok: false, error: "Završen ili otkazan posao ne može da se menja." };
  const parsed = jobPlanSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const d = parsed.data;
  const vehicleId = await checkVehicle(companyId, d.vehicleId);
  if (vehicleId === false) return { ok: false, error: GENERIC_ERROR };
  await db.job.update({
    where: { id: job.id },
    data: {
      date: fromDateInputValue(d.date),
      time: d.time || null,
      vehicleId,
      agreedAmount: d.agreedAmount ?? null,
      note: d.note || null,
    },
  });
  refresh();
  return { ok: true };
}

/** Plan vozača: „Krenuo“. */
export async function startJob(companyId: string, jobId: string): Promise<ActionResult> {
  await requireCompanyMember(companyId);
  const r = await db.job.updateMany({
    where: { id: jobId, companyId, status: "SCHEDULED" },
    data: { status: "IN_PROGRESS", startedAt: new Date() },
  });
  if (r.count !== 1) return { ok: false, error: "Posao je već pokrenut, završen ili otkazan." };
  refresh();
  return { ok: true };
}

/** „Završeno“ sa naplatom; klijent dobija link za ocenu (K7). */
export async function completeJob(
  companyId: string,
  jobId: string,
  input: CompleteJobInput,
): Promise<ActionResult> {
  await requireCompanyMember(companyId);
  const parsed = completeJobSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const r = await db.job.updateMany({
    where: { id: jobId, companyId, status: { in: ["SCHEDULED", "IN_PROGRESS"] } },
    data: {
      status: "DONE",
      paidAmount: parsed.data.paidAmount,
      paymentMethod: parsed.data.paymentMethod,
      completedAt: new Date(),
      reviewToken: randomBytes(24).toString("base64url"),
    },
  });
  if (r.count !== 1) return { ok: false, error: "Posao je već završen ili otkazan." };

  // K7: link za ocenu samo za posao preko Kombika (ručne poslove firma unosi sama, pa bi ocene mogle biti lažne).
  const job = await db.job.findUnique({
    where: { id: jobId },
    select: {
      requestId: true,
      reviewToken: true,
      company: { select: { name: true } },
      customer: { select: { name: true, email: true } },
    },
  });
  if (job?.requestId && job.customer?.email && job.reviewToken) {
    await sendEmail({
      to: job.customer.email,
      subject: `Kako je prošlo sa firmom ${job.company.name}?`,
      template: "review_request_client",
      entityId: jobId,
      once: true,
      react: createElement(ReviewRequestEmail, {
        name: job.customer.name.split(" ")[0],
        companyName: job.company.name,
        url: `${appUrl()}/ocena/${job.reviewToken}`,
        appUrl: appUrl(),
      }),
    });
  }
  refresh();
  return { ok: true };
}

/** F7: otkazivanje uvek sa razlogom; klijent dobija email ako ima adresu. */
export async function cancelJob(
  companyId: string,
  jobId: string,
  input: CancelJobInput,
): Promise<ActionResult> {
  await requireCompanyMember(companyId);
  const parsed = cancelJobSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const job = await companyJob(companyId, jobId);
  if (!job || !canDo(job.status as JobStatusKey, "cancel")) {
    return { ok: false, error: "Posao je već završen ili otkazan." };
  }
  const { reason, note } = parsed.data;
  if (
    reason === "CLIENT_LAST_MINUTE" &&
    !isWithin24h(toDateInputValue(job.date), job.time, new Date())
  ) {
    return {
      ok: false,
      error:
        "„U poslednji čas“ važi za otkazivanje manje od 24 h pre termina. Izaberite drugi razlog.",
      fieldErrors: { reason: "Do termina ima više od 24 h." },
    };
  }

  const meta = CANCEL_REASONS.find((r) => r.key === reason)!;
  // K9: razlozi klijenta uvek (i za blokadu broja); otkazivanje firme samo za posao preko Kombika.
  const incidentKind =
    reason === "CLIENT_NO_SHOW"
      ? ("CLIENT_NO_SHOW" as const)
      : reason === "CLIENT_LAST_MINUTE"
        ? ("CLIENT_LATE_CANCEL" as const)
        : reason === "COMPANY" && job.requestId
          ? ("COMPANY_LATE_CANCEL" as const)
          : null;
  const objectionToken = meta.client ? randomBytes(24).toString("base64url") : null;

  await db.$transaction(async (tx) => {
    await tx.job.update({
      where: { id: job.id },
      data: {
        status: "CANCELLED",
        cancelReason: reason,
        cancelNote: note || null,
        cancelledAt: new Date(),
      },
    });
    if (incidentKind) {
      await tx.incident.create({
        data: {
          companyId,
          jobId: job.id,
          kind: incidentKind,
          description: note || null,
          customerPhone: meta.client ? (job.customer?.phone ?? null) : null,
          objectionToken,
        },
      });
    }
  });
  if (job.customer?.email) {
    await sendEmail({
      to: job.customer.email,
      subject: `${job.company.name} je otkazala prevoz`,
      template: "job_cancelled_client",
      entityId: job.id,
      once: true,
      react: createElement(JobCancelledClientEmail, {
        appUrl: appUrl(),
        name: job.customer.name.split(" ")[0],
        companyName: job.company.name,
        dateText: `${formatDateOnly(job.date)}${job.time ? ` u ${job.time}` : ""}`,
        reasonText: meta.label.toLowerCase(),
        clientReason: meta.client,
        objectionUrl: objectionToken ? `${appUrl()}/prigovor/${objectionToken}` : null,
        note: note || null,
      }),
    });
  }
  refresh();
  return { ok: true };
}

/** F8: napomena o klijentu (vidi samo firma). */
export async function saveCustomerNote(
  companyId: string,
  customerId: string,
  input: { note: string },
): Promise<ActionResult> {
  await requireCompanyMember(companyId);
  const parsed = customerNoteSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const r = await db.customer.updateMany({
    where: { id: customerId, companyId },
    data: { note: parsed.data.note || null },
  });
  if (r.count !== 1) return { ok: false, error: GENERIC_ERROR };
  refresh();
  return { ok: true };
}
