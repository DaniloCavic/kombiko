"use client";

import { useState } from "react";
import { toast } from "sonner";

import { FormError } from "@/components/forms/form-field";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { saveCustomerNote } from "@/server/actions/job";

export function CustomerNoteForm({
  companyId,
  customerId,
  initial,
}: {
  companyId: string;
  customerId: string;
  initial: string;
}) {
  const [note, setNote] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    setPending(true);
    setError(null);
    const result = await saveCustomerNote(companyId, customerId, { note });
    setPending(false);
    if (!result.ok) return setError(result.error);
    setSaved(note);
    toast.success("Napomena je sačuvana.");
  }

  return (
    <section className="bg-card grid gap-2 rounded-xl border p-4 text-sm">
      <label htmlFor="customer-note" className="font-semibold">
        Napomena (vidi samo Vaša firma)
      </label>
      <Textarea
        id="customer-note"
        rows={3}
        maxLength={1000}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="npr. 4. sprat bez lifta, zvoniti dva puta, plaća na račun"
      />
      <FormError message={error} />
      <Button onClick={save} disabled={pending || note === saved} className="w-fit" size="sm">
        {pending ? "Čuvam…" : "Sačuvaj napomenu"}
      </Button>
    </section>
  );
}
