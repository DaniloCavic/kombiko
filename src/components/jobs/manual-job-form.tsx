"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { NativeSelect } from "@/components/forms/controls";
import { FormError, FormField } from "@/components/forms/form-field";
import { applyServerErrors } from "@/components/forms/server-errors";
import { TimeSelect } from "@/components/forms/time-select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ADDRESS_KIND_LABELS } from "@/lib/jobs";
import { type ManualJobInput, type ManualJobOutput, manualJobSchema } from "@/lib/validation/job";
import { createJob } from "@/server/actions/job";

/** F7: posao dogovoren telefonom. */
export function ManualJobForm({
  companyId,
  customers,
  vehicles,
  drivers,
  date,
  customerId,
}: {
  companyId: string;
  customers: { id: string; name: string; phone: string | null }[];
  vehicles: { id: string; name: string }[];
  drivers: { id: string; name: string }[];
  date: string;
  customerId?: string;
}) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ManualJobInput, unknown, ManualJobOutput>({
    resolver: zodResolver(manualJobSchema),
    defaultValues: {
      customerId: customerId ?? "",
      customerName: "",
      customerPhone: "",
      customerEmail: "",
      title: "",
      description: "",
      addresses: [
        { kind: "PICKUP", address: "" },
        { kind: "DROPOFF", address: "" },
      ],
      date,
      time: "",
      vehicleId: vehicles.length === 1 ? vehicles[0].id : "",
      driverId: "",
      agreedAmount: "" as unknown as number,
      note: "",
    },
  });
  const { fields, append, remove } = useFieldArray({ control, name: "addresses" });
  const chosenCustomer = useWatch({ control, name: "customerId" });

  async function onSubmit(values: ManualJobOutput) {
    setFormError(null);
    const result = await createJob(companyId, values);
    const err = applyServerErrors(result, setError);
    if (err) return setFormError(err);
    if (result.ok && result.data) {
      if (result.data.warning) toast.warning(result.data.warning, { duration: 10000 });
      router.push(`/panel/poslovi/${result.data.id}`);
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-5">
      <section className="bg-card grid gap-4 rounded-xl border p-4">
        <h2 className="font-semibold">Klijent</h2>
        {customers.length ? (
          <FormField id="customerId" label="Postojeći klijent">
            <NativeSelect id="customerId" {...register("customerId")}>
              <option value="">Novi klijent</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                  {c.phone ? ` (${c.phone})` : ""}
                </option>
              ))}
            </NativeSelect>
          </FormField>
        ) : null}
        {!chosenCustomer ? (
          <>
            <FormField id="customerName" label="Ime i prezime" error={errors.customerName?.message}>
              <Input id="customerName" autoComplete="off" {...register("customerName")} />
            </FormField>
            <FormField id="customerPhone" label="Telefon" error={errors.customerPhone?.message}>
              <Input
                id="customerPhone"
                type="tel"
                inputMode="tel"
                placeholder="064 123 4567"
                {...register("customerPhone")}
              />
            </FormField>
            <FormField
              id="customerEmail"
              label="Email (nije obavezno)"
              error={errors.customerEmail?.message}
              hint="Ako ga unesete, klijent posle posla dobija link za ocenu."
            >
              <Input
                id="customerEmail"
                type="email"
                inputMode="email"
                {...register("customerEmail")}
              />
            </FormField>
          </>
        ) : null}
      </section>

      <section className="bg-card grid gap-4 rounded-xl border p-4">
        <h2 className="font-semibold">Posao</h2>
        <FormField id="title" label="Šta se radi" error={errors.title?.message}>
          <Input
            id="title"
            placeholder="npr. Selidba stana, dva kreveta i ormar"
            {...register("title")}
          />
        </FormField>
        <div className="grid gap-3">
          {fields.map((f, i) => (
            <div key={f.id} className="grid grid-cols-[7.5rem_1fr_auto] items-start gap-2">
              <NativeSelect aria-label="Vrsta adrese" {...register(`addresses.${i}.kind`)}>
                {(Object.keys(ADDRESS_KIND_LABELS) as (keyof typeof ADDRESS_KIND_LABELS)[]).map(
                  (k) => (
                    <option key={k} value={k}>
                      {ADDRESS_KIND_LABELS[k]}
                    </option>
                  ),
                )}
              </NativeSelect>
              <div>
                <Input
                  aria-label="Adresa"
                  placeholder="Ulica i broj, grad"
                  {...register(`addresses.${i}.address`)}
                />
                {errors.addresses?.[i]?.address ? (
                  <p className="text-destructive mt-1 text-sm">
                    {errors.addresses[i]?.address?.message}
                  </p>
                ) : null}
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Ukloni adresu"
                disabled={fields.length === 1}
                onClick={() => remove(i)}
              >
                <Trash2 />
              </Button>
            </div>
          ))}
          {errors.addresses?.message ? (
            <p className="text-destructive text-sm">{errors.addresses.message}</p>
          ) : null}
          {fields.length < 6 ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="w-fit"
              onClick={() => append({ kind: "STOP", address: "" })}
            >
              <Plus /> Adresa
            </Button>
          ) : null}
        </div>
        <FormField
          id="description"
          label="Detalji (nije obavezno)"
          error={errors.description?.message}
        >
          <Textarea
            id="description"
            rows={3}
            placeholder="Stvari, spratovi, lift, radnici…"
            {...register("description")}
          />
        </FormField>
      </section>

      <section className="bg-card grid gap-4 rounded-xl border p-4">
        <h2 className="font-semibold">Termin, vozilo i cena</h2>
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
        <FormField id="vehicleId" label="Kombi">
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
          label="Dogovorena cena (din, nije obavezno)"
          error={errors.agreedAmount?.message}
        >
          <Input
            id="agreedAmount"
            type="number"
            inputMode="numeric"
            {...register("agreedAmount", { valueAsNumber: true })}
          />
        </FormField>
        <FormField id="note" label="Napomena vozaču (nije obavezno)" error={errors.note?.message}>
          <Textarea id="note" rows={2} {...register("note")} />
        </FormField>
      </section>

      <FormError message={formError} />
      <Button type="submit" size="lg" disabled={isSubmitting}>
        {isSubmitting ? "Čuvam…" : "Sačuvaj posao"}
      </Button>
    </form>
  );
}
