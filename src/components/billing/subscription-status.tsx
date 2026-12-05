import { AlertTriangle, Clock, ShieldCheck } from "lucide-react";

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

export type SubscriptionAlertData = {
  tone: "info" | "warn" | "danger";
  title: string;
  lines: string[];
  cta: string;
};

/**
 * Obaveštenje o pretplati za ikonicu u zaglavlju panela (F11, SPEC 6); null = nema obaveštenja.
 * Objašnjava koliko je dana ostalo i šta se dešava ako se ne uplati.
 */
export function subscriptionAlertFor(state: SubscriptionState): SubscriptionAlertData | null {
  const hidden =
    "firma postaje neaktivna na sajtu: profil se ne vidi u pretrazi i ne stižu novi upiti.";
  switch (state.status) {
    case "TRIAL":
      return {
        tone: state.daysLeft <= 7 ? "warn" : "info",
        title: "Probni period",
        lines: [
          `Probni period (sve Pro funkcije) traje još ${days(state.daysLeft)}, do ${formatDate(state.endsAt)}`,
          "Izaberite paket na vreme da bi firma ostala vidljiva na sajtu i da biste i dalje dobijali upite.",
        ],
        cta: "Izaberi paket",
      };
    case "ACTIVE":
      return state.daysLeft <= 7
        ? {
            tone: "warn",
            title: "Paket uskoro ističe",
            lines: [
              `Paket je plaćen do ${formatDate(state.endsAt)} (još ${days(state.daysLeft)}).`,
              `Ako ga ne produžite, posle kratkog roka za uplatu ${hidden}`,
            ],
            cta: "Produži paket",
          }
        : null;
    case "GRACE":
      return {
        tone: "danger",
        title: "Paket je istekao",
        lines: [
          `Paket je istekao ${formatDate(state.endsAt)} Imate još ${days(state.daysLeft)} da uplatite pretplatu, najkasnije do ${formatDate(state.graceEndsAt)}`,
          `Ako ne uplatite, ${hidden} Poslovi i podaci ostaju sačuvani.`,
        ],
        cta: "Produži paket",
      };
    case "EXPIRED":
      return {
        tone: "danger",
        title: "Firma je neaktivna na sajtu",
        lines: [
          `Paket je istekao ${formatDate(state.endsAt)} Profil se ne vidi u pretrazi i ne stižu novi upiti.`,
          "Poslovi i podaci su sačuvani. Čim uplata bude potvrđena, firma je ponovo aktivna.",
        ],
        cta: "Produži paket",
      };
  }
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
              ? `Isteklo ${formatDate(state.endsAt)} Profil se skriva ${formatDate(state.graceEndsAt)}`
              : `Isteklo ${formatDate(state.endsAt)}`}{" "}
        Aktivnih vozila: {view.activeVehicles}.
      </p>
    </section>
  );
}
