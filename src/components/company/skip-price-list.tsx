"use client";

import { useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { skipPriceList } from "@/server/actions/company";

/** Cenovnik je opcion (SPEC 12): firma može da daje cenu samo u ponudi. */
export function SkipPriceList({ companyId, onDone }: { companyId: string; onDone: () => void }) {
  const [pending, start] = useTransition();
  return (
    <div className="grid gap-1 rounded-lg border border-dashed p-4 text-center text-sm">
      <p className="text-muted-foreground">
        Ne želite cenovnik? Na profilu će pisati „Cena po dogovoru“, a cenu dajete u svakoj ponudi.
        Klijent i dalje vidi okvirnu cenu po prosečnim cenama u gradu.
      </p>
      <Button
        type="button"
        variant="outline"
        className="mx-auto mt-2 w-fit"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const r = await skipPriceList(companyId);
            if (!r.ok) return void toast.error(r.error);
            onDone();
          })
        }
      >
        {pending ? "Čuvam…" : "Preskoči – cenu dajem po upitu"}
      </Button>
    </div>
  );
}
