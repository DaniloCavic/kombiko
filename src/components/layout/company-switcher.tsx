"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { setActiveCompany } from "@/server/actions/company";

export function CompanySwitcher({
  activeId,
  companies,
}: {
  activeId: string;
  companies: { id: string; name: string }[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  if (companies.length < 2) {
    return <p className="truncate text-sm font-medium">{companies[0]?.name}</p>;
  }

  return (
    <label className="text-muted-foreground grid gap-1 text-xs">
      Firma
      <select
        className="bg-background text-foreground h-9 w-full rounded-md border px-2 text-sm"
        value={activeId}
        disabled={pending}
        onChange={(event) => {
          const id = event.target.value;
          startTransition(async () => {
            await setActiveCompany(id);
            router.refresh();
          });
        }}
      >
        {companies.map((company) => (
          <option key={company.id} value={company.id}>
            {company.name}
          </option>
        ))}
      </select>
    </label>
  );
}
