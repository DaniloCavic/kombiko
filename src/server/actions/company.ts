"use server";

import { cookies } from "next/headers";
import { z } from "zod";

import { ACTIVE_COMPANY_COOKIE, requireCompanyMember } from "@/lib/permissions";

/** Bira aktivnu firmu u panelu (za korisnike sa više firmi). */
export async function setActiveCompany(companyId: string): Promise<void> {
  const id = z.uuid().parse(companyId);
  await requireCompanyMember(id);
  (await cookies()).set(ACTIVE_COMPANY_COOKIE, id, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
}
