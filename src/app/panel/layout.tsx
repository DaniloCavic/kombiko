import { ArrowLeftRight } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";

import { AppShell } from "@/components/layout/app-shell";
import { db } from "@/lib/db";

import { getActiveCompany, getDriverMembership, requireUser } from "@/lib/permissions";
import { SubscriptionAlert } from "@/components/billing/subscription-alert";
import { subscriptionAlertFor } from "@/components/billing/subscription-status";
import { countNewRequests } from "@/server/queries/requests";
import { subscriptionView } from "@/server/services/billing";

export default async function PanelLayout({ children }: LayoutProps<"/panel">) {
  const user = await requireUser({ returnTo: "/panel" });
  const { active, memberships } = await getActiveCompany(user);
  // Vozač nema panel firme – ima svoj ekran sa poslovima.
  if (!active && (await getDriverMembership(user.id))) redirect("/vozac");
  const [newRequests, subscription, me] = active
    ? await Promise.all([
        countNewRequests(active.companyId),
        subscriptionView(active.companyId),
        db.companyMember.findUnique({
          where: { companyId_userId: { companyId: active.companyId, userId: user.id } },
          select: { drives: true },
        }),
      ])
    : [0, null, null];

  const alert = subscription ? subscriptionAlertFor(subscription.state) : null;
  return (
    <AppShell
      section="panel"
      counts={{ "/panel/upiti": newRequests }}
      headerExtra={
        <>
          {alert ? <SubscriptionAlert alert={alert} /> : null}
          {me?.drives ? (
            <Link
              href="/vozac"
              className="text-brand inline-flex items-center gap-1 rounded-md border px-2 py-1 text-sm font-medium"
            >
              <ArrowLeftRight className="size-4" aria-hidden /> Vozač
            </Link>
          ) : null}
        </>
      }
      user={{ name: user.name, email: user.email, isAdmin: user.role === "ADMIN" }}
      companies={
        active
          ? {
              activeId: active.companyId,
              list: memberships.map((m) => ({ id: m.companyId, name: m.companyName })),
            }
          : undefined
      }
    >
      {children}
    </AppShell>
  );
}
