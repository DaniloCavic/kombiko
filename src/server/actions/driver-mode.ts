"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { DRIVING_MEMBER } from "@/lib/permissions";

/**
 * Vlasnik koji vozi: prelazak sa vozačkog ekrana u panel oslobađa vozački ekran,
 * pa može da se otvori na drugom uređaju.
 */
export async function leaveDriverMode() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (session) {
    await db.companyMember.updateMany({
      where: {
        userId: session.user.id,
        role: { not: "DRIVER" },
        driverSessionId: session.session.id,
      },
      data: { driverSessionId: null },
    });
  }
  redirect("/panel");
}

/**
 * Vlasnik preuzima vozački ekran na ovom uređaju (npr. telefon mu se ispraznio). Drugi uređaj
 * pri sledećem kliku izlazi iz vozačkog ekrana. U svakom trenutku vozački ekran je samo na jednom.
 */
export async function takeOverDriverMode() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/prijava?next=/vozac");
  await db.companyMember.updateMany({
    where: { userId: session.user.id, role: { not: "DRIVER" }, isActive: true, ...DRIVING_MEMBER },
    data: { driverSessionId: session.session.id, driverModeBlockedAt: null },
  });
  redirect("/vozac");
}
