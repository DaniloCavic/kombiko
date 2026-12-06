/**
 * Nalog klijenta (Sprint 8): podela upita na „u toku“ i „istoriju“ i šta klijent još može da uradi.
 * Čista funkcija, bez baze – testira se zasebno.
 */
import { reviewOpen } from "./job-progress";

export type HistoryRequest = {
  status: "NEW" | "OFFERS" | "ACCEPTED" | "EXPIRED" | "CANCELLED";
  createdAt: Date;
  job: {
    status: "SCHEDULED" | "IN_PROGRESS" | "DONE" | "CANCELLED";
    date: Date;
    completedAt: Date | null;
    reviewToken: string | null;
    review: unknown | null;
  } | null;
};

/** Upit je „u toku“ dok čeka ponude ili dok dogovoreni prevoz nije završen ili otkazan. */
export function isActiveRequest(r: HistoryRequest): boolean {
  if (r.status === "NEW" || r.status === "OFFERS") return true;
  if (r.status !== "ACCEPTED") return false;
  return !r.job || r.job.status === "SCHEDULED" || r.job.status === "IN_PROGRESS";
}

/** Može li klijent još da oceni prevoz (završen, neocenjen, u roku od 30 dana). */
export function canReview(r: HistoryRequest, now: Date = new Date()): boolean {
  const job = r.job;
  if (!job || job.status !== "DONE" || job.review || !job.reviewToken) return false;
  return reviewOpen(job.completedAt ?? job.date, now);
}

export function splitHistory<T extends HistoryRequest>(requests: T[]) {
  const active: T[] = [];
  const past: T[] = [];
  for (const r of requests) (isActiveRequest(r) ? active : past).push(r);
  return { active, past };
}
