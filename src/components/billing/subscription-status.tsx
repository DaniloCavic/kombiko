import { AlertTriangle, Clock, ShieldCheck } from "lucide-react";
import Link from "next/link";

import { formatDate, plural } from "@/lib/format";
import {
  PLAN_LABELS,
  type PlanCode,
  STATUS_LABELS,
  type SubscriptionState,
  type SubscriptionStatus,
} from "@/lib/plans";
import { cn } from "@/lib/utils";

export type SubscriptionViewData = {
  status: SubscriptionStatus;
  planCode: PlanCode;
  state: SubscriptionState;
  activeVehicles: number;
};

const days = (n: number) => `${n} ${plural(n, ["dan", "dana", "dana"])}`;

/** Tekst i ton trake (null = ne prikazuje se). */
export function bannerFor(state: SubscriptionState): {
  tone: "info" | "warn" | "danger";
  text: string;
} | null {
  switch (state.status) {
    case "TRIAL":
      return {
        tone: state.daysLeft <= 7 ? "warn" : "info",
        text: `Probni period (sve Pro funkcije) traje još ${days(state.daysLeft)}.`,
      };
    case "ACTIVE":
      return state.daysLeft <= 7
        ? { tone: "warn", text: `Paket ističe za ${days(state.daysLeft)}.` }
        : null;
    case "GRACE":
      return {
        tone: "danger",
        text: `Paket je istekao. Imate još ${days(state.daysLeft)} da uplatite – posle toga profil se ne vidi i ne stižu novi upiti.`,
      };
    case "EXPIRED":
      return {
        tone: "danger",
        text: "Paket je istekao: profil se ne vidi u pretrazi i ne stižu novi upiti. Poslovi i podaci su sačuvani.",
      };
  }
}

const toneClass = {
  info: "bg-brand-surface text-brand",
  warn: "bg-amber-100 text-amber-950",
  danger: "bg-red-600 text-white",
} as const;

/** Traka statusa pretplate na vrhu panela (F11, SPEC 6). */
export function SubscriptionBanner({ state }: { state: SubscriptionState }) {
  const b = bannerFor(state);
  if (!b) return null;
  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2 text-sm",
        toneClass[b.tone],
      )}
    >
      <span className="flex-1">{b.text}</span>
      <Link href="/panel/paket" className="font-semibold underline">
        {state.status === "TRIAL" ? "Izaberi paket" : "Produži paket"}
      </Link>
    </div>
  );
}

/** Kartica na stranici Paket. */
export function SubscriptionStatusCard({ view }: { view: SubscriptionViewData }) {
  const { state } = view;
  const Icon =
    state.status === "GRACE" || state.status === "EXPIRED"
      ? AlertTriangle
      : state.status === "TRIAL"
        ? Clock
        : ShieldCheck;
  return (
    <section className="bg-card grid gap-2 rounded-xl border p-4">
      <p className="flex items-center gap-2 text-lg font-semibold">
        <Icon
          className={cn(
            "size-5",
            state.status === "GRACE" || state.status === "EXPIRED" ? "text-red-600" : "text-brand",
          )}
          aria-hidden
        />
        {STATUS_LABELS[state.status]}
        {state.status === "ACTIVE" || state.status === "GRACE"
          ? ` · ${PLAN_LABELS[view.planCode]}`
          : ""}
        {state.status === "TRIAL" ? " · Pro" : ""}
      </p>
      <p className="text-muted-foreground text-sm">
        {state.status === "TRIAL"
          ? `Do ${formatDate(state.endsAt)} (još ${days(state.daysLeft)}).`
          : state.status === "ACTIVE"
            ? `Plaćeno do ${formatDate(state.endsAt)} (još ${days(state.daysLeft)}).`
            : state.status === "GRACE"
              ? `Isteklo ${formatDate(state.endsAt)}. Profil se skriva ${formatDate(state.graceEndsAt)}.`
              : `Isteklo ${formatDate(state.endsAt)}.`}{" "}
        Aktivnih vozila: {view.activeVehicles}.
      </p>
    </section>
  );
}
