"use server";

import { revalidatePath } from "next/cache";

import { db } from "@/lib/db";
import { requireUser } from "@/lib/permissions";
import { type DriverUpdateInput, driverUpdateSchema } from "@/lib/validation/driver";
import { normalizePhone } from "@/lib/validation/phone";

import { type ActionResult, invalid } from "./types";

/** Moj nalog (vlasnik/dispečer): ime i prezime i telefon. Isti podaci važe i kad vlasnik vozi. */
export async function updateMyAccount(input: DriverUpdateInput): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = driverUpdateSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  await db.user.update({
    where: { id: user.id },
    data: { name: parsed.data.name, phone: normalizePhone(parsed.data.phone) },
  });
  revalidatePath("/panel", "layout");
  revalidatePath("/vozac", "layout");
  return { ok: true };
}
