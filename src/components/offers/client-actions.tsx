"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { FormError } from "@/components/forms/form-field";
import { Button } from "@/components/ui/button";
import { acceptOffer, cancelRequest } from "@/server/actions/client-request";

/** K6: prihvatanje ponude u dva koraka (da klijent ne prihvati slučajno). */
export function AcceptOfferButton({
  token,
  offerId,
  companyName,
  amountText,
}: {
  token: string;
  offerId: string;
  companyName: string;
  amountText: string;
}) {
  const router = useRouter();
  const [confirm, setConfirm] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function accept() {
    setPending(true);
    setError(null);
    const result = await acceptOffer(token, offerId);
    setPending(false);
    if (!result.ok) return setError(result.error);
    router.refresh();
  }

  if (!confirm) {
    return (
      <Button onClick={() => setConfirm(true)} className="w-full sm:w-fit">
        Prihvati ponudu
      </Button>
    );
  }
  return (
    <div className="bg-brand-surface grid gap-2 rounded-lg p-3">
      <p>
        Prihvatate ponudu firme <b>{companyName}</b> za <b>{amountText}</b>? Ostale firme dobijaju
        obaveštenje da ste izabrali drugu ponudu.
      </p>
      <FormError message={error} />
      <div className="flex gap-2">
        <Button onClick={accept} disabled={pending}>
          {pending ? "Šaljem…" : "Da, prihvatam"}
        </Button>
        <Button variant="ghost" onClick={() => setConfirm(false)} disabled={pending}>
          Ne još
        </Button>
      </div>
    </div>
  );
}

export function CancelRequestButton({ token }: { token: string }) {
  const router = useRouter();
  const [confirm, setConfirm] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function cancel() {
    setPending(true);
    setError(null);
    const result = await cancelRequest(token);
    setPending(false);
    if (!result.ok) return setError(result.error);
    router.refresh();
  }

  if (!confirm) {
    return (
      <Button variant="outline" onClick={() => setConfirm(true)} className="w-full sm:w-fit">
        Otkaži upit
      </Button>
    );
  }
  return (
    <div className="grid gap-2 rounded-lg border p-3">
      <p>Sigurno otkazujete upit? Firme više neće moći da šalju ponude.</p>
      <FormError message={error} />
      <div className="flex gap-2">
        <Button variant="destructive" onClick={cancel} disabled={pending}>
          {pending ? "Otkazujem…" : "Da, otkaži"}
        </Button>
        <Button variant="ghost" onClick={() => setConfirm(false)} disabled={pending}>
          Nazad
        </Button>
      </div>
    </div>
  );
}
