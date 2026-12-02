"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";

/** Dugmad „Podeli profil“ (F3): Viber, WhatsApp, Facebook, kopiraj link. */
export function ShareProfile({ url, companyName }: { url: string; companyName: string }) {
  const [copied, setCopied] = useState(false);
  const text = `${companyName} – kombi prevoz i selidbe: ${url}`;
  const links = [
    { label: "Viber", href: `viber://forward?text=${encodeURIComponent(text)}` },
    { label: "WhatsApp", href: `https://wa.me/?text=${encodeURIComponent(text)}` },
    {
      label: "Facebook",
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
    },
  ];

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="grid gap-3">
      <p className="bg-muted rounded-md px-3 py-2 text-sm break-all">{url}</p>
      <div className="flex flex-wrap gap-2">
        {links.map((l) => (
          <Button key={l.label} asChild variant="outline" size="sm">
            <a href={l.href} target="_blank" rel="noopener noreferrer">
              {l.label}
            </a>
          </Button>
        ))}
        <Button type="button" variant="outline" size="sm" onClick={copy}>
          {copied ? <Check /> : <Copy />} {copied ? "Kopirano" : "Kopiraj link"}
        </Button>
      </div>
    </div>
  );
}
