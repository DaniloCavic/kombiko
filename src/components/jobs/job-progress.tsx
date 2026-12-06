import { Check } from "lucide-react";

import { formatTime } from "@/lib/format";
import { jobProgress, type ProgressJob } from "@/lib/job-progress";
import { cn } from "@/lib/utils";

/** Koraci posla za klijenta: šta je vozač označio i kada (Sprint 8). */
export function JobProgressTimeline({ job }: { job: ProgressJob }) {
  const progress = jobProgress(job);
  if (!progress) return null;
  return (
    <ol className="bg-card grid gap-0 rounded-lg border p-3 text-sm" aria-label="Status prevoza">
      {progress.steps.map((step, i) => {
        const current = step.key === progress.current;
        const last = i === progress.steps.length - 1;
        return (
          <li key={step.key} className="relative flex gap-3 pb-3 last:pb-0">
            {!last ? (
              <span
                className={cn(
                  "absolute top-6 left-[11px] h-[calc(100%-1.5rem)] w-0.5",
                  progress.steps[i + 1].done ? "bg-emerald-500" : "bg-border",
                )}
                aria-hidden
              />
            ) : null}
            <span
              className={cn(
                "relative z-10 grid size-6 shrink-0 place-items-center rounded-full border-2",
                step.done
                  ? "border-emerald-500 bg-emerald-500 text-white"
                  : "border-border bg-background",
                current && !last && "ring-4 ring-emerald-100",
              )}
              aria-hidden
            >
              {step.done ? <Check className="size-3.5" /> : null}
            </span>
            <div className="min-w-0 pt-0.5">
              <p className={cn(step.done ? "font-medium" : "text-muted-foreground")}>
                {step.label}
                {current && step.done ? <span className="sr-only"> (trenutni korak)</span> : null}
              </p>
              {step.at && step.key !== "scheduled" ? (
                <p className="text-muted-foreground text-xs">u {formatTime(step.at)}</p>
              ) : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
