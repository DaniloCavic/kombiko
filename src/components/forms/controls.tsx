import type { ComponentProps, ReactNode } from "react";

import { cn } from "@/lib/utils";

/** Izvorni <select> u stilu ostalih polja (najbolje radi na telefonu). */
export function NativeSelect({ className, ...props }: ComponentProps<"select">) {
  return (
    <select
      className={cn(
        "border-input bg-background focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:border-destructive h-10 w-full rounded-md border px-3 text-base shadow-xs outline-none focus-visible:ring-[3px] md:text-sm",
        className,
      )}
      {...props}
    />
  );
}

/** Čekboks (ili radio) sa tekstom; cela kartica je klikabilna (lako na telefonu). */
export function CheckCard({
  label,
  hint,
  className,
  type = "checkbox",
  ...props
}: Omit<ComponentProps<"input">, "type"> & {
  label: ReactNode;
  hint?: ReactNode;
  type?: "checkbox" | "radio";
}) {
  return (
    <label
      className={cn(
        "bg-background has-[:checked]:border-brand has-[:checked]:bg-brand/5 flex cursor-pointer items-start gap-3 rounded-lg border p-3 text-sm",
        className,
      )}
    >
      <input type={type} className="mt-0.5 size-4 shrink-0 accent-[var(--brand)]" {...props} />
      <span>
        <span className="font-medium">{label}</span>
        {hint ? <span className="text-muted-foreground mt-0.5 block">{hint}</span> : null}
      </span>
    </label>
  );
}

/** Prekidač da/ne kao čekboks u jednom redu. */
export function ToggleRow({
  label,
  hint,
  ...props
}: Omit<ComponentProps<"input">, "type"> & { label: ReactNode; hint?: ReactNode }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 py-2 text-sm">
      <span>
        <span className="font-medium">{label}</span>
        {hint ? <span className="text-muted-foreground block">{hint}</span> : null}
      </span>
      <input type="checkbox" className="size-5 shrink-0 accent-[var(--brand)]" {...props} />
    </label>
  );
}

export function FormSection({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="bg-card grid gap-4 rounded-xl border p-4 sm:p-6">
      <div>
        <h2 className="text-lg font-semibold">{title}</h2>
        {description ? <p className="text-muted-foreground text-sm">{description}</p> : null}
      </div>
      {children}
    </section>
  );
}
