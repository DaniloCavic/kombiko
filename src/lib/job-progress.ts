/**
 * Praćenje posla za klijenta (Sprint 8): koraci koje vozač beleži na svom ekranu.
 * Aplikacija ništa ne procenjuje – samo prikazuje šta je vozač označio i kada.
 */

export type ProgressStepKey = "scheduled" | "started" | "arrived" | "loaded" | "done";

export type ProgressJob = {
  status: "SCHEDULED" | "IN_PROGRESS" | "DONE" | "CANCELLED";
  createdAt: Date;
  startedAt: Date | null;
  arrivedAt: Date | null;
  loadedAt: Date | null;
  completedAt: Date | null;
};

export type ProgressStep = {
  key: ProgressStepKey;
  label: string;
  /** Kada je korak označen (null ako vozač nije označio međukorak ili još nije stigao do njega). */
  at: Date | null;
  done: boolean;
};

export const PROGRESS_LABELS: Record<ProgressStepKey, string> = {
  scheduled: "Zakazano",
  started: "Vozač je krenuo",
  arrived: "Vozač je na adresi preuzimanja",
  loaded: "Utovareno, na putu ka dostavi",
  done: "Završeno",
};

/** Sledeći korak koji vozač može da označi dok je posao u toku (null = ostaje samo „Završeno“). */
export function nextDriverStep(job: Pick<ProgressJob, "status" | "arrivedAt" | "loadedAt">) {
  if (job.status !== "IN_PROGRESS") return null;
  if (!job.arrivedAt) return "arrived" as const;
  if (!job.loadedAt) return "loaded" as const;
  return null;
}

/**
 * Koraci za prikaz. Kad je posao završen, i preskočeni međukoraci se računaju kao urađeni
 * (vozač nije morao da ih označi), ali bez vremena. Otkazan posao vraća null.
 */
export function jobProgress(
  job: ProgressJob,
): { steps: ProgressStep[]; current: ProgressStepKey } | null {
  if (job.status === "CANCELLED") return null;
  const finished = job.status === "DONE";
  const times: [ProgressStepKey, Date | null][] = [
    ["scheduled", job.createdAt],
    ["started", job.startedAt],
    ["arrived", job.arrivedAt],
    ["loaded", job.loadedAt],
    ["done", finished ? job.completedAt : null],
  ];
  // Poslednji označeni korak; svi pre njega su urađeni čak i bez vremena.
  let lastIndex = 0;
  times.forEach(([, at], i) => {
    if (at) lastIndex = i;
  });
  if (finished) lastIndex = times.length - 1;
  else if (job.status === "IN_PROGRESS") lastIndex = Math.max(lastIndex, 1);
  const steps = times.map(([key, at], i) => ({
    key,
    label: PROGRESS_LABELS[key],
    at,
    done: i <= lastIndex,
  }));
  return { steps, current: steps[lastIndex].key };
}

/** Rok za ocenu posla: 30 dana od završetka (odluka 6.12.2026.). */
export const REVIEW_WINDOW_DAYS = 30;

export function reviewDeadline(completedAt: Date): Date {
  return new Date(completedAt.getTime() + REVIEW_WINDOW_DAYS * 24 * 60 * 60 * 1000);
}

export function reviewOpen(completedAt: Date | null, now: Date = new Date()): boolean {
  return completedAt !== null && now.getTime() <= reviewDeadline(completedAt).getTime();
}
