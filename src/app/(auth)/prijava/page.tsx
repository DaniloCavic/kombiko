import type { Metadata } from "next";

import { safeRedirectPath } from "@/lib/safe-redirect";

import { SignInForm } from "./sign-in-form";

export const metadata: Metadata = { title: "Prijava" };

export default async function SignInPage({ searchParams }: PageProps<"/prijava">) {
  const params = await searchParams;
  const next = typeof params.next === "string" ? safeRedirectPath(params.next, "") : "";
  return <SignInForm next={next || null} />;
}
