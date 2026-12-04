"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { setOwnerDrives } from "@/server/actions/drivers";

/** „I ja vozim“: vlasnik se pojavljuje među vozačima i dobija prekidač Vlasnik ⇄ Vozač. */
export function OwnerDrivesToggle({ companyId, drives }: { companyId: string; drives: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  function toggle() {
    start(async () => {
      const r = await setOwnerDrives(companyId, !drives);
      if (!r.ok) return void toast.error(r.error);
      toast.success(
        drives
          ? "Više niste u spisku vozača."
          : "Uključeno. Gore desno je dugme „Vozač“ za vozački ekran.",
      );
      router.refresh();
    });
  }
  return (
    <Button
      size="sm"
      variant={drives ? "outline" : "default"}
      onClick={toggle}
      disabled={pending}
      className="sm:w-fit"
    >
      {drives ? "Isključi „I ja vozim“" : "Uključi „I ja vozim“"}
    </Button>
  );
}
