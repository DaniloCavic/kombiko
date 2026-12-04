"use client";

import { SlidersHorizontal, X } from "lucide-react";
import { type ReactNode, useState } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Filteri: na računaru uvek sa strane, na telefonu iza dugmeta „Filteri“ (preko celog ekrana). */
export function FiltersDrawer({ count, children }: { count: number; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        type="button"
        variant="outline"
        className="w-full lg:hidden"
        onClick={() => setOpen(true)}
      >
        <SlidersHorizontal aria-hidden /> Filteri{count ? ` (${count})` : ""}
      </Button>
      <div
        className={cn(
          "lg:static lg:block",
          open ? "fixed inset-0 z-50 overflow-y-auto bg-white p-4" : "hidden",
        )}
      >
        <div className="mb-3 flex items-center justify-between lg:hidden">
          <p className="text-lg font-semibold">Filteri</p>
          <Button type="button" variant="ghost" size="icon" onClick={() => setOpen(false)}>
            <X aria-hidden />
            <span className="sr-only">Zatvori</span>
          </Button>
        </div>
        {children}
      </div>
    </>
  );
}
