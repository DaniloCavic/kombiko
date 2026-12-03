import { db } from "@/lib/db";

/** Upiti koji još čekaju odgovor firme (brojač u meniju i na početnoj panela). */
export async function countNewRequests(companyId: string): Promise<number> {
  return db.requestRecipient.count({
    where: {
      companyId,
      status: { in: ["SENT", "VIEWED"] },
      request: { status: { in: ["NEW", "OFFERS"] } },
    },
  });
}
