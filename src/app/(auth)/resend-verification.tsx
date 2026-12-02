"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { authErrorMessage } from "@/lib/auth-errors";

/** Dugme „Pošalji ponovo" za link za potvrdu emaila. */
export function ResendVerification({ email }: { email: string }) {
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);

  async function resend() {
    setState("sending");
    setError(null);
    const { error } = await authClient.sendVerificationEmail({
      email,
      callbackURL: "/potvrda-emaila",
    });
    if (error) {
      setError(authErrorMessage(error));
      setState("idle");
      return;
    }
    setState("sent");
  }

  return (
    <div className="grid gap-2">
      <Button variant="outline" onClick={resend} disabled={state !== "idle"}>
        {state === "sending"
          ? "Šaljemo…"
          : state === "sent"
            ? "Link je ponovo poslat"
            : "Pošalji link ponovo"}
      </Button>
      {error ? <p className="text-destructive text-sm">{error}</p> : null}
    </div>
  );
}
