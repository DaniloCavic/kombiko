import type { Metadata } from "next";

import { getCatalog } from "@/server/queries/company";

import { SignUpForm } from "./sign-up-form";

export const metadata: Metadata = { title: "Registracija" };

export default async function SignUpPage() {
  const { cities } = await getCatalog();
  return <SignUpForm cities={cities} />;
}
