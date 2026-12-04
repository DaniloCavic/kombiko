import "server-only";

import { db } from "@/lib/db";

/** Kombiji i članovi firme za izbor u formi troška. */
export async function expenseOptions(companyId: string) {
  const [vehicles, members] = await Promise.all([
    db.vehicle.findMany({
      where: { companyId },
      orderBy: { name: "asc" },
      select: { id: true, name: true, plate: true },
    }),
    db.companyMember.findMany({
      where: { companyId },
      orderBy: { createdAt: "asc" },
      select: { id: true, role: true, user: { select: { name: true } } },
    }),
  ]);
  const roleLabel = { OWNER: "vlasnik", DISPATCHER: "dispečer", DRIVER: "vozač" } as const;
  return {
    vehicles: vehicles.map((v) => ({ id: v.id, name: v.plate ? `${v.name} (${v.plate})` : v.name })),
    members: members.map((m) => ({ id: m.id, name: `${m.user.name} (${roleLabel[m.role]})` })),
  };
}
