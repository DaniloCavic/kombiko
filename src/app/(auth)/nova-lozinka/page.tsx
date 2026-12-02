import type { Metadata } from "next";

import { ResetPasswordForm } from "./reset-password-form";

export const metadata: Metadata = { title: "Nova lozinka" };

export default async function ResetPasswordPage({ searchParams }: PageProps<"/nova-lozinka">) {
  const { token, error } = await searchParams;
  return (
    <ResetPasswordForm
      token={typeof token === "string" ? token : null}
      invalid={typeof error === "string"}
    />
  );
}
