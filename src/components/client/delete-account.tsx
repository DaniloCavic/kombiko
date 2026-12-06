"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { deleteMyClientAccount } from "@/server/actions/account";

/** Brisanje naloga klijenta uz potvrdu rečju OBRIŠI. */
export function DeleteClientAccount() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [pending, start] = useTransition();

  if (!open) {
    return (
      <Button variant="outline" className="w-fit" onClick={() => setOpen(true)}>
        Obriši nalog
      </Button>
    );
  }
  return (
    <form
      className="grid gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await deleteMyClientAccount(text.trim());
          if (!r.ok) return void toast.error(r.error);
          // Sesija je obrisana zajedno sa nalogom.
          router.replace("/");
          router.refresh();
        });
      }}
    >
      <p className="text-sm">
        Brisanjem naloga gubite pregled istorije na jednom mestu. Upiti i prevozi ostaju kod firmi
        kojima su poslati, a linkove iz emailova i dalje možete da otvorite.
      </p>
      <Label htmlFor="delete-confirm">Upišite OBRIŠI za potvrdu</Label>
      <Input
        id="delete-confirm"
        value={text}
        onChange={(e) => setText(e.target.value)}
        autoComplete="off"
      />
      <div className="flex gap-2">
        <Button type="submit" variant="destructive" disabled={pending || text.trim() !== "OBRIŠI"}>
          {pending ? "Brišemo…" : "Obriši nalog"}
        </Button>
        <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
          Odustani
        </Button>
      </div>
    </form>
  );
}
