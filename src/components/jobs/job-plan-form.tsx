"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { NativeSelect } from "@/components/forms/controls";
import { FormError, FormField } from "@/components/forms/form-field";
import { applyServerErrors } from "@/components/forms/server-errors";
import { TimeSelect } from "@/components/forms/time-select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { type JobPlanInput, type JobPlanOutput, jobPlanSchema } from "@/lib/validation/job";
import { updateJobPlan } from "@/server/actions/job";

/** Termin, vozilo, cena i napomena vozaču. */
export function JobPlanForm({
  companyId,
  jobId,
  initial,
  vehicles,
  drivers,
}: {
  companyId: string;
  jobId: string;
  initial: JobPlanInput;
  vehicles: { id: string; name: string }[];
  drivers: { id: string; name: string }[];
}) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting, isDirty },
    reset,
  } = useForm<JobPlanInput, unknown, JobPlanOutput>({
    resolver: zodResolver(jobPlanSchema),
    defaultValues: initial,
  });

  async function onSubmit(values: JobPlanOutput) {
    setFormError(null);
    const result = await updateJobPlan(companyId, jobId, values);
    const err = applyServerErrors(result, setError);
    if (err) return setFormError(err);
    if (result.ok && result.data?.warning) toast.warning(result.data.warning, { duration: 10000 });
    else toast.success("Sačuvano.");
    reset(values as unknown as JobPlanInput);
    router.refresh();
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="bg-card grid gap-4 rounded-xl border p-4"
    >
      <h2 className="font-semibold">Termin, kombi i vozač</h2>
      <div className="grid grid-cols-2 gap-3 [&>*]:min-w-0">
        <FormField id="date" label="Datum" error={errors.date?.message}>
          <Input id="date" type="date" {...register("date")} />
        </FormField>
        <FormField id="time" label="Vreme" error={errors.time?.message}>
          <TimeSelect
            id="time"
            from="05:00"
            to="23:00"
            placeholder="Bez vremena"
            {...register("time")}
          />
        </FormField>
      </div>
      <FormField id="vehicleId" label="Kombi" hint="Bez kombija posao ne može da se pokrene.">
        <NativeSelect id="vehicleId" {...register("vehicleId")}>
          <option value="">Nije dodeljeno</option>
          {vehicles.map((v) => (
            <option key={v.id} value={v.id}>
              {v.name}
            </option>
          ))}
        </NativeSelect>
      </FormField>
      <FormField
        id="driverId"
        label="Vozač"
        hint={
          drivers.length === 0
            ? "Vozače dodajete na stranici Vozači."
            : "Vidi posao na svom telefonu."
        }
      >
        <NativeSelect id="driverId" {...register("driverId")}>
          <option value="">Nije dodeljen</option>
          {drivers.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </NativeSelect>
      </FormField>
      <FormField
        id="agreedAmount"
        label="Dogovorena cena (din)"
        error={errors.agreedAmount?.message}
      >
        <Input
          id="agreedAmount"
          type="number"
          inputMode="numeric"
          {...register("agreedAmount", { valueAsNumber: true })}
        />
      </FormField>
      <FormField
        id="note"
        label="Napomena vozaču (klijent je ne vidi)"
        error={errors.note?.message}
      >
        <Textarea id="note" rows={2} {...register("note")} />
      </FormField>
      <FormError message={formError} />
      <Button type="submit" disabled={isSubmitting || !isDirty}>
        {isSubmitting ? "Čuvam…" : "Sačuvaj"}
      </Button>
    </form>
  );
}
