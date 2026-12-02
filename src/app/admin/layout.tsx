import { AppShell } from "@/components/layout/app-shell";
import { requireAdmin } from "@/lib/permissions";

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const user = await requireAdmin();
  return (
    <AppShell section="admin" user={{ name: user.name, email: user.email, isAdmin: true }}>
      {children}
    </AppShell>
  );
}
