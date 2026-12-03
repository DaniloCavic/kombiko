import type { Metadata } from "next";

import { getCatalog } from "@/server/queries/company";

import { SignUpForm } from "./sign-up-form";

export const metadata: Metadata = { title: "Registracija" };

// Lista gradova dolazi iz baze, a baza nije dostupna tokom build-a na Railway-u.
export const dynamic = "force-dynamic";

export default async function SignUpPage() {
  const { cities } = await getCatalog();
  return <SignUpForm cities={cities} />;
}
