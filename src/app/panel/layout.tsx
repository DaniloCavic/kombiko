import { AppShell } from "@/components/layout/app-shell";
import { CompanySwitcher } from "@/components/layout/company-switcher";
import { redirect } from "next/navigation";

import { getActiveCompany, getDriverMembership, requireUser } from "@/lib/permissions";
import { SubscriptionBanner } from "@/components/billing/subscription-status";
import { countNewRequests } from "@/server/queries/requests";
import { subscriptionView } from "@/server/services/billing";

export default async function PanelLayout({ children }: LayoutProps<"/panel">) {
  const user = await requireUser({ returnTo: "/panel" });
  const { active, memberships } = await getActiveCompany(user);
  // Vozač nema panel firme – ima svoj ekran sa poslovima.
  if (!active && (await getDriverMembership(user.id))) redirect("/vozac");
  const [newRequests, subscription] = active
    ? await Promise.all([countNewRequests(active.companyId), subscriptionView(active.companyId)])
    : [0, null];

  return (
    <AppShell
      section="panel"
      counts={{ "/panel/upiti": newRequests }}
      banner={subscription ? <SubscriptionBanner state={subscription.state} /> : null}
      user={{ name: user.name, email: user.email, isAdmin: user.role === "ADMIN" }}
      sidebarTop={
        active ? (
          <CompanySwitcher
            activeId={active.companyId}
            companies={memberships.map((m) => ({ id: m.companyId, name: m.companyName }))}
          />
        ) : null
      }
    >
      {children}
    </AppShell>
  );
}
