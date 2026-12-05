"use client";

import { Bell, BellOff, Download, Share, SquarePlus } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { Button } from "@/components/ui/button";

type InstallPrompt = Event & { prompt: () => Promise<void>; userChoice: Promise<unknown> };

const VAPID_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";

function isStandalone() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function isIos() {
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
}

function urlBase64ToUint8Array(base64: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, "+").replace(/_/g, "/"));
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

/** „Instaliraj aplikaciju“: Android/Chrome dugme, a na iPhone-u uputstvo (Deli → Dodaj na početni ekran). */
export function InstallApp() {
  const [prompt, setPrompt] = useState<InstallPrompt | null>(null);
  const [state, setState] = useState<"unknown" | "installed" | "ios" | "other">("unknown");

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- stanje zavisi od pregledača
    setState(isStandalone() ? "installed" : isIos() ? "ios" : "other");
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setPrompt(e as InstallPrompt);
    };
    const onInstalled = () => setState("installed");
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (state === "unknown") return null;
  if (state === "installed") {
    return <p className="text-muted-foreground text-sm">Aplikacija je instalirana na ovom uređaju.</p>;
  }
  if (state === "ios") {
    return (
      <div className="grid gap-1 text-sm">
        <p className="font-medium">Instalirajte Kombiko na iPhone:</p>
        <ol className="text-muted-foreground list-decimal pl-5">
          <li>
            Otvorite ovu stranicu u Safariju i dodirnite <Share className="inline size-4" /> (Deli).
          </li>
          <li>
            Izaberite <SquarePlus className="inline size-4" /> „Dodaj na početni ekran“.
          </li>
          <li>Pokrenite Kombiko sa ikonice – tada mogu da se uključe i obaveštenja.</li>
        </ol>
      </div>
    );
  }
  if (!prompt) {
    return (
      <p className="text-muted-foreground text-sm">
        Da biste instalirali aplikaciju, otvorite meni pregledača (⋮) i izaberite „Instaliraj
        aplikaciju“ ili „Dodaj na početni ekran“.
      </p>
    );
  }
  return (
    <Button
      type="button"
      variant="outline"
      onClick={async () => {
        await prompt.prompt();
        setPrompt(null);
      }}
    >
      <Download /> Instaliraj aplikaciju
    </Button>
  );
}

/** Uključivanje/isključivanje push obaveštenja na ovom uređaju. */
export function PushToggle() {
  const [status, setStatus] = useState<
    "loading" | "unsupported" | "off" | "on" | "denied" | "ios-install" | "not-configured"
  >("loading");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!VAPID_KEY) {
      setStatus("not-configured");
      return;
    }
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
      setStatus(isIos() && !isStandalone() ? "ios-install" : "unsupported");
      return;
    }
    if (Notification.permission === "denied") {
      setStatus("denied");
      return;
    }
    const reg = await navigator.serviceWorker.getRegistration();
    const sub = await reg?.pushManager.getSubscription();
    setStatus(sub ? "on" : "off");
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- čita stanje pregledača
    refresh().catch(() => setStatus("unsupported"));
  }, [refresh]);

  async function enable() {
    setBusy(true);
    setError(null);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setStatus(permission === "denied" ? "denied" : "off");
        return;
      }
      const reg =
        (await navigator.serviceWorker.getRegistration()) ??
        (await navigator.serviceWorker.register("/sw.js", { scope: "/" }));
      await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(VAPID_KEY),
      });
      const res = await fetch("/api/push", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(sub.toJSON()),
      });
      if (!res.ok) throw new Error("subscribe");
      setStatus("on");
    } catch {
      setError("Obaveštenja nisu uključena. Pokušajte ponovo.");
    } finally {
      setBusy(false);
    }
  }

  async function disable() {
    setBusy(true);
    setError(null);
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      const sub = await reg?.pushManager.getSubscription();
      if (sub) {
        await fetch("/api/push", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ endpoint: sub.endpoint }),
        });
        await sub.unsubscribe();
      }
      setStatus("off");
    } catch {
      setError("Isključivanje nije uspelo. Pokušajte ponovo.");
    } finally {
      setBusy(false);
    }
  }

  if (status === "loading") return null;
  if (status === "not-configured") {
    return (
      <p className="text-muted-foreground text-sm">
        Obaveštenja na telefonu uskoro stižu. Do tada sve važno šaljemo emailom.
      </p>
    );
  }
  if (status === "unsupported") {
    return (
      <p className="text-muted-foreground text-sm">
        Obaveštenja nisu dostupna u ovom pregledaču.
      </p>
    );
  }
  if (status === "ios-install") {
    return (
      <p className="text-muted-foreground text-sm">
        Na iPhone-u obaveštenja rade tek kad instalirate aplikaciju (uputstvo iznad).
      </p>
    );
  }
  if (status === "denied") {
    return (
      <p className="text-muted-foreground text-sm">
        Obaveštenja su blokirana u podešavanjima pregledača. Dozvolite ih za ovaj sajt pa osvežite
        stranicu.
      </p>
    );
  }
  return (
    <div className="grid gap-2">
      {status === "on" ? (
        <Button type="button" variant="outline" disabled={busy} onClick={disable}>
          <BellOff /> Isključi obaveštenja na ovom uređaju
        </Button>
      ) : (
        <Button type="button" disabled={busy} onClick={enable}>
          <Bell /> Uključi obaveštenja
        </Button>
      )}
      {error ? <p className="text-destructive text-sm">{error}</p> : null}
    </div>
  );
}

/** Kartica za panel i vozački ekran: instalacija + obaveštenja. */
export function AppToolsCard({ driver = false }: { driver?: boolean }) {
  return (
    <section className="bg-card grid gap-3 rounded-xl border p-4">
      <div>
        <h2 className="font-semibold">Aplikacija na telefonu</h2>
        <p className="text-muted-foreground text-sm">
          {driver
            ? "Instalirajte Kombiko i uključite obaveštenja – javićemo Vam kad dobijete novi posao."
            : "Instalirajte Kombiko i uključite obaveštenja – javićemo Vam za svaki novi upit i prihvaćenu ponudu, odmah, bez čekanja emaila."}
        </p>
      </div>
      <InstallApp />
      <PushToggle />
    </section>
  );
}

/** Kontrolna tabla: podsetnik da se uključe obaveštenja, samo dok nisu uključena na ovom uređaju. */
export function PushNudge() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (!VAPID_KEY || !("serviceWorker" in navigator) || !("PushManager" in window)) return;
    if (Notification.permission === "denied") return;
    let hidden = false;
    try {
      hidden = localStorage.getItem("kombiko-push-nudge") === "hidden";
    } catch {}
    if (hidden) return;
    navigator.serviceWorker
      .getRegistration()
      .then((reg) => reg?.pushManager.getSubscription())
      .then((sub) => setShow(!sub))
      .catch(() => undefined);
  }, []);
  if (!show) return null;
  return (
    <section className="border-brand/30 bg-brand/5 grid gap-2 rounded-xl border p-4 text-sm">
      <p className="font-semibold">Ne propustite nijedan upit</p>
      <p>Uključite obaveštenja na ovom telefonu – javićemo Vam čim stigne novi upit.</p>
      <div className="flex flex-wrap items-center gap-3">
        <PushToggle />
        <button
          type="button"
          className="text-muted-foreground underline"
          onClick={() => {
            try {
              localStorage.setItem("kombiko-push-nudge", "hidden");
            } catch {}
            setShow(false);
          }}
        >
          Ne sada
        </button>
      </div>
    </section>
  );
}
