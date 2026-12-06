import "server-only";

import { randomBytes } from "node:crypto";

import { createElement } from "react";

import { db } from "@/lib/db";
import { sendEmail } from "@/lib/email/send";
import { DriverDepartedClientEmail } from "@/lib/email/templates/request-flow";
import { ReviewRequestEmail } from "@/lib/email/templates/reputation";
import { appUrl } from "@/lib/env";
import type { CompleteJobOutput } from "@/lib/validation/job";

type RunResult = { ok: true } | { ok: false; error: string };

/** Koji posao sme da se pokrene/završi: posao firme, a za vozača samo njemu dodeljen. */
export type JobScope = { companyId: string; driverMemberId?: string };

const scopeWhere = (jobId: string, s: JobScope) => ({
  id: jobId,
  companyId: s.companyId,
  ...(s.driverMemberId ? { driverId: s.driverMemberId } : {}),
});

/**
 * „Krenuo“ (5B1): posao mora imati kombi, a na jednom kombiju (i kod jednog vozača) može biti
 * samo jedan posao u toku. Zaključavanje po kombiju sprečava dva istovremena pokretanja.
 */
export async function startJobCore(jobId: string, scope: JobScope): Promise<RunResult> {
  const r = await startJobTx(jobId, scope);
  if (r.ok) await notifyDeparture(jobId);
  return r;
}

async function startJobTx(jobId: string, scope: JobScope): Promise<RunResult> {
  return db.$transaction(async (tx) => {
    const job = await tx.job.findFirst({
      where: scopeWhere(jobId, scope),
      select: {
        id: true,
        status: true,
        vehicleId: true,
        driverId: true,
        vehicle: { select: { isActive: true, plate: true } },
      },
    });
    if (!job || job.status !== "SCHEDULED")
      return { ok: false, error: "Posao je već pokrenut, završen ili otkazan." } as const;
    if (!job.vehicleId || !job.vehicle)
      return { ok: false, error: "Pre polaska poslu dodelite kombi." } as const;
    if (!job.vehicle.isActive)
      return {
        ok: false,
        error: "Kombi ovog posla nije aktivan. Uključite ga ili dodelite drugi kombi.",
      } as const;

    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${job.vehicleId}))`;
    const busyVehicle = await tx.job.findFirst({
      where: { vehicleId: job.vehicleId, status: "IN_PROGRESS", id: { not: job.id } },
      select: { title: true },
    });
    if (busyVehicle) {
      return {
        ok: false,
        error: `Na kombiju ${job.vehicle.plate ?? ""} je već posao u toku („${busyVehicle.title}“). Prvo ga završite.`,
      } as const;
    }
    if (job.driverId) {
      const busyDriver = await tx.job.findFirst({
        where: { driverId: job.driverId, status: "IN_PROGRESS", id: { not: job.id } },
        select: { title: true },
      });
      if (busyDriver) {
        return {
          ok: false,
          error: `Vozač već ima posao u toku („${busyDriver.title}“). Prvo ga završite.`,
        } as const;
      }
    }
    const r = await tx.job.updateMany({
      where: { id: job.id, status: "SCHEDULED" },
      data: { status: "IN_PROGRESS", startedAt: new Date() },
    });
    if (r.count !== 1) return { ok: false, error: "Posao je već pokrenut." } as const;
    return { ok: true } as const;
  });
}

/** Sprint 8: email klijentu kad vozač krene (samo za posao preko Kombika, jednom po poslu). */
async function notifyDeparture(jobId: string) {
  const job = await db.job.findUnique({
    where: { id: jobId },
    select: {
      company: { select: { name: true } },
      vehicle: { select: { plate: true } },
      driver: { select: { user: { select: { name: true, phone: true } } } },
      request: { select: { customerName: true, customerEmail: true, publicToken: true } },
    },
  });
  const req = job?.request;
  if (!job || !req?.customerEmail) return;
  const driver = job.driver?.user;
  const driverText = driver
    ? `Vozač: ${driver.name}${driver.phone ? `, ${driver.phone}` : ""}${job.vehicle?.plate ? ` · kombi ${job.vehicle.plate}` : ""}`
    : job.vehicle?.plate
      ? `Kombi: ${job.vehicle.plate}`
      : null;
  await sendEmail({
    to: req.customerEmail,
    subject: `Vozač firme ${job.company.name} je krenuo ka Vama`,
    template: "driver_departed_client",
    entityId: jobId,
    once: true,
    react: createElement(DriverDepartedClientEmail, {
      name: req.customerName.split(" ")[0],
      companyName: job.company.name,
      driverText,
      url: `${appUrl()}/upit/${req.publicToken}`,
      appUrl: appUrl(),
    }),
  });
}

export type DriverStep = "arrived" | "loaded";

/** Sprint 8: „Stigao na preuzimanje“ i „Utovareno, na putu“ – samo dok je posao u toku, redom. */
export async function advanceJobCore(
  jobId: string,
  scope: JobScope,
  step: DriverStep,
): Promise<RunResult> {
  const now = new Date();
  const r = await db.job.updateMany({
    where:
      step === "arrived"
        ? { ...scopeWhere(jobId, scope), status: "IN_PROGRESS", arrivedAt: null }
        : {
            ...scopeWhere(jobId, scope),
            status: "IN_PROGRESS",
            arrivedAt: { not: null },
            loadedAt: null,
          },
    data: step === "arrived" ? { arrivedAt: now } : { loadedAt: now },
  });
  if (r.count !== 1)
    return { ok: false, error: "Ovaj korak je već označen ili posao nije u toku." };
  return { ok: true };
}

/** „Završeno“ sa naplatom; klijent dobija link za ocenu (K7). */
export async function completeJobCore(
  jobId: string,
  scope: JobScope,
  input: CompleteJobOutput,
): Promise<RunResult> {
  const r = await db.job.updateMany({
    where: { ...scopeWhere(jobId, scope), status: { in: ["SCHEDULED", "IN_PROGRESS"] } },
    data: {
      status: "DONE",
      paidAmount: input.paidAmount,
      paymentMethod: input.paymentMethod,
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
  return { ok: true };
}
