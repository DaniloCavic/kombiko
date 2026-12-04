"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/permissions";
import { slugify } from "@/lib/slug";
import {
  type CityInput,
  citySchema,
  type ServiceInput,
  serviceSchema,
  SETTING_KEYS,
  type SettingsInput,
  settingsSchema,
} from "@/lib/validation/admin";

import { type ActionResult, GENERIC_ERROR, invalid } from "./types";

const idSchema = z.uuid();

/** A5: čuva podešavanja platforme. */
export async function saveSettings(input: SettingsInput): Promise<ActionResult> {
  await requireAdmin();
  const parsed = settingsSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  await db.$transaction(
    SETTING_KEYS.map((key) =>
      db.setting.upsert({
        where: { key },
        create: { key, value: parsed.data[key] },
        update: { value: parsed.data[key] },
      }),
    ),
  );
  revalidatePath("/admin/sifarnici");
  return { ok: true };
}

async function freeSlug(table: "city" | "service", base: string, exceptId?: string) {
  let slug = base || "stavka";
  for (let i = 2; i < 50; i++) {
    const taken =
      table === "city"
        ? await db.city.findFirst({
            where: { slug, ...(exceptId ? { id: { not: exceptId } } : {}) },
          })
        : await db.serviceType.findFirst({
            where: { slug, ...(exceptId ? { id: { not: exceptId } } : {}) },
          });
    if (!taken) return slug;
    slug = `${base}-${i}`;
  }
  return `${base}-${Date.now()}`;
}

/** A5: novi grad ili izmena postojećeg (slug se ne menja – SEO linkovi ostaju isti). */
export async function saveCity(cityId: string | null, input: CityInput): Promise<ActionResult> {
  await requireAdmin();
  if (cityId && !idSchema.safeParse(cityId).success) return { ok: false, error: GENERIC_ERROR };
  const parsed = citySchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  if (cityId) {
    await db.city.update({ where: { id: cityId }, data: parsed.data });
  } else {
    await db.city.create({
      data: { ...parsed.data, slug: await freeSlug("city", slugify(parsed.data.name)) },
    });
  }
  revalidatePath("/admin/sifarnici");
  revalidatePath("/", "layout");
  return { ok: true };
}

/** A5: nova usluga ili izmena (ugašena usluga se ne nudi u formama, stari upiti ostaju). */
export async function saveService(
  serviceId: string | null,
  input: ServiceInput,
): Promise<ActionResult> {
  await requireAdmin();
  if (serviceId && !idSchema.safeParse(serviceId).success)
    return { ok: false, error: GENERIC_ERROR };
  const parsed = serviceSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  if (serviceId) {
    await db.serviceType.update({ where: { id: serviceId }, data: parsed.data });
  } else {
    await db.serviceType.create({
      data: { ...parsed.data, slug: await freeSlug("service", slugify(parsed.data.name)) },
    });
  }
  revalidatePath("/admin/sifarnici");
  revalidatePath("/", "layout");
  return { ok: true };
}
