"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { NativeSelect } from "@/components/forms/controls";
import { FormError, FormField } from "@/components/forms/form-field";
import { ImageUpload } from "@/components/forms/image-upload";
import { applyServerErrors } from "@/components/forms/server-errors";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EXPENSE_CATEGORIES } from "@/lib/expenses";
import { type ExpenseInput, type ExpenseOutput, expenseSchema } from "@/lib/validation/expense";
import { createExpense, deleteExpense, updateExpense } from "@/server/actions/expense";

type Option = { id: string; name: string };

/** Unos i izmena troška (F9). Kod „Plate“ bira se za koga je plata. */
export function ExpenseForm({
  companyId,
  expenseId,
  initial,
  vehicles,
  members,
  onDone,
}: {
  companyId: string;
  expenseId?: string;
  initial: ExpenseInput;
  vehicles: Option[];
  members: Option[];
  onDone?: () => void;
}) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const [deleting, startDelete] = useTransition();
  const {
    register,
    control,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ExpenseInput, unknown, ExpenseOutput>({
    resolver: zodResolver(expenseSchema),
    defaultValues: initial,
  });
  const category = useWatch({ control, name: "category" });

  async function onSubmit(values: ExpenseOutput) {
    setFormError(null);
    const result = expenseId
      ? await updateExpense(companyId, expenseId, values)
      : await createExpense(companyId, values);
    const err = applyServerErrors(result, setError);
    if (err) return setFormError(err);
    toast.success(expenseId ? "Trošak je izmenjen." : "Trošak je dodat.");
    if (expenseId) {
      router.push("/panel/troskovi");
    } else {
      reset({ ...initial, date: values.date });
      router.refresh();
    }
    onDone?.();
  }

  function onDelete() {
    if (!expenseId || !confirm("Obrisati ovaj trošak?")) return;
    startDelete(async () => {
      const res = await deleteExpense(companyId, expenseId);
      if (!res.ok) return setFormError(res.error);
      toast.success("Trošak je obrisan.");
      router.push("/panel/troskovi");
    });
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-3">
        <FormField id="date" label="Datum" error={errors.date?.message}>
          <Input id="date" type="date" {...register("date")} aria-invalid={!!errors.date} />
        </FormField>
        <FormField id="category" label="Kategorija" error={errors.category?.message}>
          <NativeSelect id="category" {...register("category")}>
            {EXPENSE_CATEGORIES.map((c) => (
              <option key={c.key} value={c.key}>
                {c.label}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <FormField id="amount" label="Iznos (din)" error={errors.amount?.message}>
          <Input
            id="amount"
            type="number"
            inputMode="numeric"
            aria-invalid={!!errors.amount}
            {...register("amount", { valueAsNumber: true })}
          />
        </FormField>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {category === "SALARY" ? (
          <FormField id="memberId" label="Plata za" hint="Vozač ili član firme">
            <Controller
              control={control}
              name="memberId"
              render={({ field }) => (
                <NativeSelect
                  id="memberId"
                  value={field.value ?? ""}
                  onChange={(e) => field.onChange(e.target.value || null)}
                >
                  <option value="">Bez imena</option>
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </NativeSelect>
              )}
            />
          </FormField>
        ) : null}
        <FormField id="vehicleId" label="Kombi" hint="Opciono, za statistiku po kombiju">
          <Controller
            control={control}
            name="vehicleId"
            render={({ field }) => (
              <NativeSelect
                id="vehicleId"
                value={field.value ?? ""}
                onChange={(e) => field.onChange(e.target.value || null)}
              >
                <option value="">Bez kombija (opšti trošak)</option>
                {vehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name}
                  </option>
                ))}
              </NativeSelect>
            )}
          />
        </FormField>
        <FormField id="note" label="Napomena" error={errors.note?.message}>
          <Input id="note" placeholder="npr. pumpa NIS, Futoški put" {...register("note")} />
        </FormField>
      </div>
      <FormField id="receipt" label="Slika računa" hint="Vidite je samo vi i dispečer">
        <Controller
          control={control}
          name="receiptKey"
          render={({ field }) => (
            <ImageUpload
              companyId={companyId}
              purpose="receipt"
              value={field.value ? [field.value] : []}
              onChange={(keys) => field.onChange(keys[0] ?? null)}
              max={1}
              label="Slikaj račun"
            />
          )}
        />
      </FormField>
      <FormError message={formError} />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Čuvam…" : expenseId ? "Sačuvaj izmene" : "Dodaj trošak"}
        </Button>
        {expenseId ? (
          <Button type="button" variant="outline" onClick={onDelete} disabled={deleting}>
            Obriši
          </Button>
        ) : null}
      </div>
    </form>
  );
}
