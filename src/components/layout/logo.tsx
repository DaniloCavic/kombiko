import Link from "next/link";

import { cn } from "@/lib/utils";

/**
 * Znak: kombi + ruta + lokacijska oznaka (SPEC 12).
 * Privremeni SVG po uzoru na dizajn – zameniti originalnim fajlom od dizajnera.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 48" className={cn("h-8 w-auto", className)} aria-hidden>
      {/* ruta */}
      <path
        d="M4 46c10-6 22-5 32-7s16-6 13-12"
        fill="none"
        stroke="#14B8A6"
        strokeWidth="4"
        strokeLinecap="round"
      />
      {/* kombi */}
      <path
        d="M3 15a4 4 0 0 1 4-4h22c2 0 3.5.8 4.6 2.2L39 20h1.5A3.5 3.5 0 0 1 44 23.5V31a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"
        fill="#0B2D6B"
      />
      <path d="M26 14h2.5c1 0 1.8.4 2.4 1.2L34.5 20H26z" fill="#fff" />
      <circle cx="12" cy="33" r="5" fill="#0B2D6B" stroke="#fff" strokeWidth="2" />
      <circle cx="35" cy="33" r="5" fill="#0B2D6B" stroke="#fff" strokeWidth="2" />
      {/* lokacijska oznaka */}
      <path d="M52 2a8 8 0 0 0-8 8c0 6 8 14 8 14s8-8 8-14a8 8 0 0 0-8-8z" fill="#14B8A6" />
      <circle cx="52" cy="10" r="3" fill="#fff" />
    </svg>
  );
}

export function Logo({ href = "/", className }: { href?: string; className?: string }) {
  return (
    <Link
      href={href}
      className={cn(
        "text-brand flex items-center gap-2 text-xl font-bold tracking-tight",
        className,
      )}
      aria-label="Kombiko – početna"
    >
      <LogoMark />
      <span>Kombiko</span>
    </Link>
  );
}
