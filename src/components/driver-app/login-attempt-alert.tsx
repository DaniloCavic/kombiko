"use client";

import { useEffect, useState } from "react";

const KEY = "kombiko_login_attempt_seen";

/**
 * Obaveštenje vozaču kad neko pokuša da se prijavi na njegov nalog sa drugog uređaja.
 * Proverava na 30 s dok je ekran otvoren (i beleži da je vozač aktivan).
 */
export function LoginAttemptAlert() {
  const [attemptAt, setAttemptAt] = useState<string | null>(null);

  useEffect(() => {
    let stopped = false;
    async function check() {
      if (document.visibilityState !== "visible") return;
      try {
        const r = await fetch("/api/vozac/status", { cache: "no-store" });
        if (!r.ok) return;
        const { loginBlockedAt } = (await r.json()) as { loginBlockedAt: string | null };
        let seen: string | null = null;
        try {
          seen = localStorage.getItem(KEY);
        } catch {}
        if (!stopped && loginBlockedAt && loginBlockedAt !== seen) setAttemptAt(loginBlockedAt);
      } catch {}
    }
    void check();
    const id = setInterval(check, 30_000);
    document.addEventListener("visibilitychange", check);
    return () => {
      stopped = true;
      clearInterval(id);
      document.removeEventListener("visibilitychange", check);
    };
  }, []);

  if (!attemptAt) return null;
  const time = new Date(attemptAt).toLocaleString("sr-RS", {
    timeZone: "Europe/Belgrade",
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
  return (
    <div role="alert" className="grid gap-2 rounded-xl border border-red-300 bg-red-50 p-4 text-sm">
      <p className="font-semibold text-red-900">Neko je pokušao da se prijavi na vaš nalog</p>
      <p className="text-red-900">
        Pokušaj sa drugog uređaja ({time}) je odbijen – dva uređaja ne mogu biti prijavljena u isto
        vreme. Ako to niste bili vi, promenite lozinku u profilu i javite vlasniku firme.
      </p>
      <button
        type="button"
        className="w-fit font-medium text-red-900 underline"
        onClick={() => {
          try {
            localStorage.setItem(KEY, attemptAt);
          } catch {}
          setAttemptAt(null);
        }}
      >
        U redu
      </button>
    </div>
  );
}
