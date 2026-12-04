"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2 } from "lucide-react";
import { useCallback, useState, useTransition } from "react";
import { useForm } from "react-hook-form";

import { NativeSelect } from "@/components/forms/controls";
import { FormError, FormField } from "@/components/forms/form-field";
import { applyServerErrors } from "@/components/forms/server-errors";
import { Turnstile } from "@/components/request/turnstile";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { CONTACT_TOPICS, contactSchema, type ContactInput } from "@/lib/validation/contact";
import { sendContactMessage } from "@/server/actions/contact";

export function ContactForm() {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const onToken = useCallback((t: string | null) => setToken(t), []);
  const form = useForm<ContactInput>({
    resolver: zodResolver(contactSchema),
    defaultValues: { name: "", email: "", phone: "", topic: "client", message: "" },
  });
  const e = form.formState.errors;

  if (sent) {
    return (
      <div className="flex items-start gap-3 rounded-lg border bg-green-50 p-4 text-green-900">
        <CheckCircle2 className="mt-0.5 size-5 shrink-0" />
        <p>Hvala! Poruka je poslata. Odgovaramo na email, najčešće istog ili sledećeg radnog dana.</p>
      </div>
    );
  }

  return (
    <form
      noValidate
      className="grid gap-4"
      onSubmit={form.handleSubmit((values) => {
        setError(null);
        start(async () => {
          const res = await sendContactMessage({ ...values, turnstileToken: token ?? undefined });
          const msg = applyServerErrors(res, form.setError);
          if (msg) setError(msg);
          else setSent(true);
        });
      })}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="name" label="Ime i prezime" error={e.name?.message}>
          <Input id="name" autoComplete="name" {...form.register("name")} />
        </FormField>
        <FormField id="email" label="Email" error={e.email?.message}>
          <Input id="email" type="email" autoComplete="email" {...form.register("email")} />
        </FormField>
        <FormField id="phone" label="Telefon (nije obavezno)" error={e.phone?.message}>
          <Input id="phone" type="tel" autoComplete="tel" {...form.register("phone")} />
        </FormField>
        <FormField id="topic" label="Tema" error={e.topic?.message}>
          <NativeSelect id="topic" {...form.register("topic")}>
            {CONTACT_TOPICS.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </NativeSelect>
        </FormField>
      </div>
      <FormField id="message" label="Poruka" error={e.message?.message}>
        <Textarea id="message" rows={6} {...form.register("message")} />
      </FormField>
      <Turnstile onToken={onToken} />
      <FormError message={error} />
      <Button type="submit" disabled={pending || !token} className="w-full sm:w-auto">
        {pending ? "Šaljem…" : "Pošalji poruku"}
      </Button>
    </form>
  );
}
