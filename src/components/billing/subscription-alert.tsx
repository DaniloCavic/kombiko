"use client";

import { AlertTriangle, BellRing, Clock } from "lucide-react";
import Link from "next/link";

import type { SubscriptionAlertData } from "@/components/billing/subscription-status";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

const iconFor = { info: Clock, warn: BellRing, danger: AlertTriangle } as const;
const toneClass = {
  info: "text-brand",
  warn: "text-amber-600",
  danger: "text-red-600",
} as const;

/** Ikonica u zaglavlju panela: klik otvara objašnjenje statusa pretplate i dugme za uplatu. */
export function SubscriptionAlert({ alert }: { alert: SubscriptionAlertData }) {
  const Icon = iconFor[alert.tone];
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className={cn("relative", toneClass[alert.tone])}
          aria-label={`Obaveštenje: ${alert.title}`}
        >
          <Icon className="size-5" aria-hidden />
          {alert.tone !== "info" ? (
            <span
              className={cn(
                "absolute top-1.5 right-1.5 size-2 rounded-full",
                alert.tone === "danger" ? "animate-pulse bg-red-600" : "bg-amber-500",
              )}
              aria-hidden
            />
          ) : null}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="center"
        collisionPadding={16}
        className="grid w-80 max-w-[calc(100vw-2rem)] gap-2 p-4"
      >
        <p className={cn("flex items-center gap-2 font-semibold", toneClass[alert.tone])}>
          <Icon className="size-5 shrink-0" aria-hidden /> {alert.title}
        </p>
        {alert.lines.map((line) => (
          <p key={line} className="text-sm">
            {line}
          </p>
        ))}
        <Button asChild className="mt-1">
          <Link href="/panel/paket">{alert.cta}</Link>
        </Button>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
