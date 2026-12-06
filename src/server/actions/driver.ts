"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { db } from "@/lib/db";
import { requireDriver } from "@/lib/permissions";
import { type CompleteJobInput, completeJobSchema } from "@/lib/validation/job";
import { type DriverUpdateInput, driverUpdateSchema } from "@/lib/validation/driver";
import { normalizePhone } from "@/lib/validation/phone";
import { advanceJobCore, completeJobCore, startJobCore } from "@/server/services/job-run";

import { type ActionResult, GENERIC_ERROR, invalid } from "./types";

const idSchema = z.uuid();

function refresh() {
  revalidatePath("/vozac", "layout");
  revalidatePath("/panel", "layout");
}

/** Vozač: „Krenuo“ – samo za posao koji mu je dodeljen; jedan posao u toku po kombiju i vozaču. */
export async function driverStartJob(jobId: string): Promise<ActionResult> {
  const d = await requireDriver();
  if (!idSchema.safeParse(jobId).success) return { ok: false, error: GENERIC_ERROR };
  const r = await startJobCore(jobId, { companyId: d.companyId, driverMemberId: d.memberId });
  if (!r.ok) return r;
  refresh();
  return { ok: true };
}

const stepSchema = z.enum(["arrived", "loaded"]);

/** Vozač: „Stigao na preuzimanje“ / „Utovareno, na putu“ – klijent to vidi na stranici upita. */
export async function driverAdvanceJob(
  jobId: string,
  step: "arrived" | "loaded",
): Promise<ActionResult> {
  const d = await requireDriver();
  if (!idSchema.safeParse(jobId).success || !stepSchema.safeParse(step).success)
    return { ok: false, error: GENERIC_ERROR };
  const r = await advanceJobCore(
    jobId,
    { companyId: d.companyId, driverMemberId: d.memberId },
    step,
  );
  if (!r.ok) return r;
  refresh();
  return { ok: true };
}

/** Vozač: „Završeno“ sa naplatom. */
export async function driverCompleteJob(
  jobId: string,
  input: CompleteJobInput,
): Promise<ActionResult> {
  const d = await requireDriver();
  if (!idSchema.safeParse(jobId).success) return { ok: false, error: GENERIC_ERROR };
  const parsed = completeJobSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const r = await completeJobCore(
    jobId,
    { companyId: d.companyId, driverMemberId: d.memberId },
    parsed.data,
  );
  if (!r.ok) return r;
  refresh();
  return { ok: true };
}

/** Vozač menja svoje ime i telefon (telefon klijent vidi uz posao). */
export async function updateMyDriverProfile(input: DriverUpdateInput): Promise<ActionResult> {
  const d = await requireDriver();
  const parsed = driverUpdateSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  await db.user.update({
    where: { id: d.user.id },
    data: { name: parsed.data.name, phone: normalizePhone(parsed.data.phone) },
  });
  refresh();
  return { ok: true };
}
