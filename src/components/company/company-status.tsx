import { CircleAlert, Clock, Rocket } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";

import { ONBOARDING_STEPS } from "./onboarding-steps";
import { ResubmitButton } from "./resubmit-button";

/** Kartica na početnoj panela: šta firma treba sledeće da uradi. */
export function CompanyStatusCard({
  companyId,
  status,
  onboardingStep,
  rejectReason,
  slug,
}: {
  companyId: string;
  status: "PENDING" | "ACTIVE" | "BLOCKED";
  onboardingStep: number;
  rejectReason: string | null;
  slug: string;
}) {
  if (status === "BLOCKED") {
    return (
      <div className="border-destructive/40 bg-destructive/5 flex gap-3 rounded-xl border p-4">
        <CircleAlert className="text-destructive size-5 shrink-0" aria-hidden />
        <p className="text-sm">
          Firma je blokirana. Za više informacija pišite nam preko stranice Kontakt.
        </p>
      </div>
    );
  }

  if (onboardingStep < 4) {
    const next = ONBOARDING_STEPS[onboardingStep];
    return (
      <div className="border-brand/30 bg-card grid gap-4 rounded-xl border p-5">
        <div className="flex gap-3">
          <Rocket className="text-brand-accent size-6 shrink-0" aria-hidden />
          <div>
            <h2 className="font-semibold">Podesite profil – oko 5 minuta</h2>
            <p className="text-muted-foreground text-sm">
              Korak {onboardingStep + 1} od 4: {next.title}. Kad dodate vozilo i cenovnik, profil
              ide na odobrenje.
            </p>
          </div>
        </div>
        <ol className="grid grid-cols-4 gap-1" aria-label="Napredak">
          {ONBOARDING_STEPS.map((s) => (
            <li
              key={s.n}
              className={`h-2 rounded-full ${s.n <= onboardingStep ? "bg-brand-accent" : "bg-muted"}`}
            >
              <span className="sr-only">
                {s.title}: {s.n <= onboardingStep ? "gotovo" : "nije gotovo"}
              </span>
            </li>
          ))}
        </ol>
        <Button asChild size="lg" className="w-full sm:w-fit">
          <Link href={`/panel/onboarding?korak=${onboardingStep + 1}`}>Nastavi podešavanje</Link>
        </Button>
      </div>
    );
  }

  if (status === "PENDING" && rejectReason) {
    return (
      <div className="border-warning/60 bg-warning/10 grid gap-3 rounded-xl border p-5">
        <div className="flex gap-3">
          <CircleAlert className="size-5 shrink-0 text-amber-700" aria-hidden />
          <div>
            <h2 className="font-semibold">Profil treba dopuniti</h2>
            <p className="text-sm">Razlog: „{rejectReason}“</p>
          </div>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button asChild variant="outline">
            <Link href="/panel/profil">Ispravi profil</Link>
          </Button>
          <ResubmitButton companyId={companyId} />
        </div>
      </div>
    );
  }

  if (status === "PENDING") {
    return (
      <div className="bg-card flex gap-3 rounded-xl border p-5">
        <Clock className="text-brand size-6 shrink-0" aria-hidden />
        <div>
          <h2 className="font-semibold">Profil čeka odobrenje</h2>
          <p className="text-muted-foreground text-sm">
            Proveravamo podatke, obično u roku od jednog radnog dana. Javićemo vam emailom. U
            međuvremenu možete da sredite vozila, cenovnik i galeriju.
          </p>
          <Link href={`/f/${slug}`} className="text-brand mt-2 inline-block text-sm underline">
            Pogledaj kako profil izgleda
          </Link>
        </div>
      </div>
    );
  }

  return null;
}
