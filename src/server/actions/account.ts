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
  revalidatePath("/moj-nalog");
  return { ok: true };
}

/**
 * Brisanje naloga klijenta (bez firme). Upiti i poslovi ostaju kod firmi kojima su poslati –
 * briše se samo nalog (prijava, sesije, push). Vlasnik firme i vozač nalog brišu preko podrške.
 */
export async function deleteMyClientAccount(confirm: string): Promise<ActionResult> {
  const user = await requireUser();
  if (confirm !== "OBRIŠI") {
    return { ok: false, error: "Upišite OBRIŠI da potvrdite brisanje naloga." };
  }
  if (user.role === "ADMIN") return { ok: false, error: "Admin nalog se ne može obrisati ovde." };
  const member = await db.companyMember.findFirst({
    where: { userId: user.id },
    select: { id: true },
  });
  if (member) {
    return {
      ok: false,
      error: "Nalog je povezan sa firmom. Za brisanje nam se javite preko stranice Kontakt.",
    };
  }
  await db.user.delete({ where: { id: user.id } });
  return { ok: true };
}
