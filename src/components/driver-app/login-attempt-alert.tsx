"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const KEY = "kombiko_login_attempt_seen";

/**
 * Obaveštenje vozaču kad neko pokuša da se prijavi na njegov nalog sa drugog uređaja.
 * Proverava na 30 s dok je ekran otvoren (i beleži da je vozač aktivan).
 */
export function LoginAttemptAlert({ ownerMode = false }: { ownerMode?: boolean }) {
  const router = useRouter();
  const [attemptAt, setAttemptAt] = useState<string | null>(null);

  useEffect(() => {
    let stopped = false;
    async function check() {
      if (document.visibilityState !== "visible") return;
      try {
        const r = await fetch("/api/vozac/status", { cache: "no-store" });
        if (!r.ok) return;
        const data = (await r.json()) as {
          loginBlockedAt?: string | null;
          busy?: boolean;
          signedOut?: boolean;
        };
        // Vozački ekran je preuzet na drugom uređaju ili je prijava istekla.
        if (data.busy) return void router.replace("/panel/vozacki-ekran?preuzeto=1");
        if (data.signedOut) return void router.replace("/prijava?next=/vozac");
        const loginBlockedAt = data.loginBlockedAt ?? null;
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
  }, [router]);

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
      {ownerMode ? (
        <>
          <p className="font-semibold text-red-900">Pokušaj otvaranja vozačkog ekrana</p>
          <p className="text-red-900">
            Neko je pokušao da otvori vozački ekran sa drugog uređaja ({time}). To je odbijeno jer
            vozački ekran može biti otvoren samo na jednom uređaju. Ako to niste bili vi, promenite
            lozinku u profilu.
          </p>
        </>
      ) : (
        <>
          <p className="font-semibold text-red-900">Neko je pokušao da se prijavi na vaš nalog</p>
          <p className="text-red-900">
            Pokušaj sa drugog uređaja ({time}) je odbijen – dva uređaja ne mogu biti prijavljena u
            isto vreme. Ako to niste bili vi, promenite lozinku u profilu i javite vlasniku firme.
          </p>
        </>
      )}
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
