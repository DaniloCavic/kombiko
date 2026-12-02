"use server";

import { revalidatePath } from "next/cache";

import { db } from "@/lib/db";
import { requireCompanyMember } from "@/lib/permissions";
import { notifyAdminIfReady } from "@/server/services/company";
import { type PriceListInput, priceListSchema } from "@/lib/validation/price-list";

import { type ActionResult, invalid } from "./types";

export async function savePriceList(
  companyId: string,
  input: PriceListInput,
  options?: { onboarding?: boolean },
): Promise<ActionResult> {
  await requireCompanyMember(companyId);
  const parsed = priceListSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  await db.priceList.upsert({
    where: { companyId },
    create: { companyId, ...parsed.data },
    update: parsed.data,
  });
  if (options?.onboarding) {
    await db.company.updateMany({
      where: { id: companyId, onboardingStep: { lt: 4 } },
      data: { onboardingStep: 4 },
    });
  }
  await notifyAdminIfReady(companyId);
  revalidatePath("/panel", "layout");
  return { ok: true };
}
