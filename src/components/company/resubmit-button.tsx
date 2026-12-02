"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { resubmitCompany } from "@/server/actions/company";

export function ResubmitButton({ companyId }: { companyId: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <Button
      disabled={pending}
      onClick={() =>
        start(async () => {
          const r = await resubmitCompany(companyId);
          if (!r.ok) return void toast.error(r.error);
          toast.success("Profil je poslat na ponovnu proveru.");
          router.refresh();
        })
      }
    >
      {pending ? "Šaljem…" : "Pošalji ponovo na proveru"}
    </Button>
  );
}
