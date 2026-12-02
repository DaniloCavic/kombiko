import type { Metadata } from "next";

import { NewCompanyForm } from "@/components/company/new-company-form";
import { requireUser } from "@/lib/permissions";
import { getCatalog } from "@/server/queries/company";

export const metadata: Metadata = { title: "Nova firma" };

export default async function NewCompanyPage() {
  const user = await requireUser({ returnTo: "/panel/firme/nova" });
  const { cities } = await getCatalog();
  return (
    <div className="grid max-w-xl gap-6">
      <div>
        <h1 className="text-2xl font-semibold">Nova firma</h1>
        <p className="text-muted-foreground text-sm">
          Imate više firmi (npr. u različitim gradovima)? Svaka ima svoj profil, vozila i pretplatu,
          a između njih birate u meniju.
        </p>
      </div>
      <div className="bg-card rounded-xl border p-4 sm:p-6">
        <NewCompanyForm cities={cities} defaultPhone={user.phone ?? ""} />
      </div>
    </div>
  );
}
