"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { FormError, FormField } from "@/components/forms/form-field";
import { applyServerErrors } from "@/components/forms/server-errors";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { formatRsd } from "@/lib/format";
import { type OfferInput, type OfferOutput, offerSchema } from "@/lib/validation/offer";
import { sendOffer } from "@/server/actions/offer";

/** F6: ponuda – iznos (predlog po cenovniku), šta je uključeno, važi do, napomena. */
export function OfferForm({
  companyId,
  requestId,
  suggested,
  hasPriceList,
  today,
  lastDay,
  defaultValid,
  defaultIncludes,
  exact = false,
}: {
  companyId: string;
  requestId: string;
  suggested: number | null;
  hasPriceList: boolean;
  today: string;
  lastDay: string;
  defaultValid: string;
  defaultIncludes: string;
  /** Cena ture se prepisuje tačno (bez zaokruživanja na 100 din). */
  exact?: boolean;
}) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<OfferInput, unknown, OfferOutput>({
    resolver: zodResolver(offerSchema),
    defaultValues: {
      amount: suggested ? (exact ? suggested : Math.round(suggested / 100) * 100) : ("" as unknown as number),
      includes: defaultIncludes,
      validUntil: defaultValid,
      note: "",
    },
  });

  async function onSubmit(values: OfferOutput) {
    setFormError(null);
    const result = await sendOffer(companyId, requestId, values);
    const err = applyServerErrors(result, setError);
    if (err) return setFormError(err);
    toast.success("Ponuda je poslata klijentu.");
    router.refresh();
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="bg-card grid gap-4 rounded-xl border p-4"
    >
      <h2 className="font-semibold">Pošaljite ponudu</h2>
      <FormField
        id="amount"
        label="Cena (din)"
        error={errors.amount?.message}
        hint={
          suggested
            ? `Po ${hasPriceList ? "Vašem cenovniku" : "prosečnom cenovniku (niste uneli svoj)"}: ${formatRsd(suggested)}. Možete da promenite.`
            : undefined
        }
      >
        <Input
          id="amount"
          type="number"
          inputMode="numeric"
          step={exact ? 1 : 100}
          aria-invalid={!!errors.amount}
          {...register("amount", { valueAsNumber: true })}
        />
      </FormField>
      <FormField id="includes" label="Šta je uključeno" error={errors.includes?.message}>
        <Textarea
          id="includes"
          rows={2}
          aria-invalid={!!errors.includes}
          {...register("includes")}
        />
      </FormField>
      <FormField
        id="validUntil"
        label="Ponuda važi do"
        error={errors.validUntil?.message}
        hint="Najkasnije do datuma prevoza."
      >
        <Input id="validUntil" type="date" min={today} max={lastDay} {...register("validUntil")} />
      </FormField>
      <FormField
        id="note"
        label="Napomena za klijenta (nije obavezno)"
        error={errors.note?.message}
      >
        <Textarea
          id="note"
          rows={2}
          placeholder="npr. Možemo i ranije ujutru; parking rešavamo mi."
          {...register("note")}
        />
      </FormField>
      <FormError message={formError} />
      <Button type="submit" size="lg" disabled={isSubmitting}>
        {isSubmitting ? "Šaljem…" : "Pošalji ponudu"}
      </Button>
      <p className="text-muted-foreground text-xs">
        Klijent dobija email i vidi Vaš telefon. Ponudu posle slanja ne možete da menjate.
      </p>
    </form>
  );
}
