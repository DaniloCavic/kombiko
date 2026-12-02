"use client";

import Link from "next/link";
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
    return (
      <div className="flex items-center justify-between gap-2">
        <p className="truncate text-sm font-medium">{companies[0]?.name}</p>
        <Link href="/panel/firme/nova" className="text-brand shrink-0 text-xs underline">
          + Firma
        </Link>
      </div>
    );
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
      <Link href="/panel/firme/nova" className="text-brand text-xs underline">
        + Dodaj firmu
      </Link>
    </label>
  );
}
