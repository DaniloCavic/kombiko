import { AppShell } from "@/components/layout/app-shell";
import { CompanySwitcher } from "@/components/layout/company-switcher";
import { getActiveCompany, requireUser } from "@/lib/permissions";
import { countNewRequests } from "@/server/queries/requests";

export default async function PanelLayout({ children }: LayoutProps<"/panel">) {
  const user = await requireUser({ returnTo: "/panel" });
  const { active, memberships } = await getActiveCompany(user);
  const newRequests = active ? await countNewRequests(active.companyId) : 0;

  return (
    <AppShell
      section="panel"
      counts={{ "/panel/upiti": newRequests }}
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
